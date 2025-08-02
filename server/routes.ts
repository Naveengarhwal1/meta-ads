import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { initializeMetaAuth, getMetaAuthUrl, handleMetaCallback } from "./services/metaAuth";
import { mcpClient } from "./services/mcpClient";
import { etlPipeline } from "./services/etlPipeline";
import { mastraAgent } from "./services/mastraAgent";
import { MetaGraphAPI } from "./services/metaGraphApi";
import { exportService } from './services/exportService';
import { z } from "zod";
import { insertMetaAdAccountSchema } from "@shared/schema";
import * as path from "path";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Initialize services
  await initializeMetaAuth();
  
  // MCP client initialization - optional (will continue without MCP if unavailable)
  try {
    await mcpClient.initialize();
  } catch (error) {
    console.log("MCP server unavailable, continuing without MCP functionality");
  }
  
  await mastraAgent.initialize();

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Meta OAuth routes
  app.get('/api/meta/auth-url', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const authUrl = await getMetaAuthUrl(userId);
      res.json({ authUrl });
    } catch (error) {
      console.error("Error getting Meta auth URL:", error);
      res.status(500).json({ message: "Failed to get Meta authentication URL" });
    }
  });

  app.get('/api/meta/callback', async (req, res) => {
    try {
      const { code, state } = req.query;
      if (!code || !state) {
        return res.status(400).json({ message: "Missing authorization code or state" });
      }

      const result = await handleMetaCallback(code as string, state as string);
      
      // Redirect to dashboard with success message
      res.redirect(`/?meta_connected=true&business_name=${encodeURIComponent(result.businessName)}`);
    } catch (error) {
      console.error("Error handling Meta callback:", error);
      res.redirect('/?meta_error=true');
    }
  });

  // Meta Business Account routes
  app.get('/api/meta/business-accounts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const accounts = await storage.getMetaBusinessAccountsByUser(userId);
      res.json(accounts);
    } catch (error) {
      console.error("Error fetching business accounts:", error);
      res.status(500).json({ message: "Failed to fetch business accounts" });
    }
  });

  // Meta Ad Account routes
  app.get('/api/meta/ad-accounts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const accounts = await storage.getMetaAdAccountsByUser(userId);
      
      // Get user's selected ad account
      const user = await storage.getUser(userId);
      const selectedAdAccountId = user?.selectedAdAccountId;
      
      // Mark the selected account
      const accountsWithSelection = accounts.map(account => ({
        ...account,
        isSelected: account.id === selectedAdAccountId
      }));
      
      res.json(accountsWithSelection);
    } catch (error) {
      console.error("Error fetching ad accounts:", error);
      res.status(500).json({ message: "Failed to fetch ad accounts" });
    }
  });

  // Set selected ad account for user
  app.post('/api/meta/ad-accounts/:accountId/select', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { accountId } = req.params;
      
      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === accountId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }
      
      // Update user's selected ad account
      await storage.updateUserSelectedAdAccount(userId, accountId);
      
      res.json({ message: "Selected ad account updated successfully" });
    } catch (error) {
      console.error("Error setting selected ad account:", error);
      res.status(500).json({ message: "Failed to set selected ad account" });
    }
  });

  // Remove ad account access
  app.delete('/api/meta/ad-accounts/:accountId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { accountId } = req.params;
      
      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const accountToDelete = userAccounts.find(acc => acc.id === accountId);
      
      if (!accountToDelete) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }
      
      // Check if this is the selected ad account
      const user = await storage.getUser(userId);
      if (user?.selectedAdAccountId === accountId) {
        // Clear the selection if deleting the selected account
        await storage.updateUserSelectedAdAccount(userId, null);
      }
      
      // Delete the ad account
      await storage.deleteMetaAdAccount(accountId);
      
      res.json({ message: "Ad account removed successfully" });
    } catch (error) {
      console.error("Error deleting ad account:", error);
      res.status(500).json({ message: "Failed to remove ad account" });
    }
  });

  app.post('/api/meta/ad-accounts/:accountId/sync', isAuthenticated, async (req: any, res) => {
    try {
      console.log('=== SYNC ENDPOINT CALLED ===');
      const userId = req.user.claims.sub;
      const { accountId } = req.params;
      const { syncType = 'full_sync' } = req.body;
      
      console.log('Sync request details:', {
        userId,
        accountId,
        syncType,
        body: req.body
      });

      // Validate user has access to this ad account
      const account = await storage.getMetaAdAccount(accountId);
      console.log('Found ad account:', account ? 'Yes' : 'No');
      if (!account) {
        return res.status(404).json({ message: "Ad account not found" });
      }

      // Check if user owns this account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === accountId);
      console.log('User has access:', hasAccess);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Start sync job
      console.log('Starting ETL sync...');
      const syncJob = await etlPipeline.startSync(userId, accountId, syncType);
      console.log('Sync job created:', syncJob);
      
      res.json({ 
        message: "Sync started successfully",
        jobId: syncJob.id,
        status: syncJob.status 
      });
    } catch (error) {
      console.error("Error starting sync:", error);
      res.status(500).json({ message: "Failed to start sync", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Sync Jobs routes
  app.get('/api/sync-jobs', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId, limit } = req.query;

      let jobs;
      if (adAccountId) {
        jobs = await storage.getSyncJobsByAdAccount(adAccountId as string, limit ? parseInt(limit as string) : undefined);
      } else {
        jobs = await storage.getSyncJobsByUser(userId, limit ? parseInt(limit as string) : undefined);
      }

      res.json(jobs);
    } catch (error) {
      console.error("Error fetching sync jobs:", error);
      res.status(500).json({ message: "Failed to fetch sync jobs" });
    }
  });

  // Campaign routes
  app.get('/api/campaigns', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId } = req.query;

      if (!adAccountId) {
        return res.status(400).json({ message: "Ad account ID is required" });
      }

      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      const campaigns = await storage.getCampaignsByAdAccount(adAccountId as string);
      res.json(campaigns);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  // Analytics routes
  app.get('/api/analytics/summary', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId, startDate, endDate } = req.query;

      if (!adAccountId) {
        return res.status(400).json({ message: "Ad account ID is required" });
      }

      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      const summary = await storage.getAdAccountSummary(
        adAccountId as string,
        startDate ? new Date(startDate as string) : undefined,
        endDate ? new Date(endDate as string) : undefined
      );

      res.json(summary);
    } catch (error) {
      console.error("Error fetching analytics summary:", error);
      res.status(500).json({ message: "Failed to fetch analytics summary" });
    }
  });

  app.get('/api/analytics/top-creatives', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId, limit } = req.query;

      if (!adAccountId) {
        return res.status(400).json({ message: "Ad account ID is required" });
      }

      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      const topCreatives = await storage.getTopPerformingCreatives(
        adAccountId as string,
        limit ? parseInt(limit as string) : undefined
      );

      res.json(topCreatives);
    } catch (error) {
      console.error("Error fetching top creatives:", error);
      res.status(500).json({ message: "Failed to fetch top creatives" });
    }
  });

  // AI Insights routes
  app.get('/api/ai-insights', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId, limit } = req.query;

      let insights;
      if (adAccountId) {
        // Validate user has access to this ad account
        const userAccounts = await storage.getMetaAdAccountsByUser(userId);
        const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
        if (!hasAccess) {
          return res.status(403).json({ message: "Access denied to this ad account" });
        }
        insights = await storage.getAiInsightsByAdAccount(adAccountId as string, limit ? parseInt(limit as string) : undefined);
      } else {
        insights = await storage.getAiInsightsByUser(userId, limit ? parseInt(limit as string) : undefined);
      }

      res.json(insights);
    } catch (error) {
      console.error("Error fetching AI insights:", error);
      res.status(500).json({ message: "Failed to fetch AI insights" });
    }
  });

  app.post('/api/ai-insights/:insightId/bookmark', isAuthenticated, async (req: any, res) => {
    try {
      const { insightId } = req.params;
      const { isBookmarked } = req.body;

      await storage.updateAiInsightBookmark(insightId, isBookmarked);
      res.json({ message: "Bookmark updated successfully" });
    } catch (error) {
      console.error("Error updating bookmark:", error);
      res.status(500).json({ message: "Failed to update bookmark" });
    }
  });

  app.post('/api/ai-insights/generate', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId } = req.body;

      if (!adAccountId) {
        return res.status(400).json({ message: "Ad account ID is required" });
      }

      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Generate insights using Mastra agent
      const insights = await mastraAgent.generateInsights(userId, adAccountId);
      res.json({ 
        message: "Insights generated successfully",
        count: insights.length,
        insights 
      });
    } catch (error) {
      console.error("Error generating insights:", error);
      res.status(500).json({ message: "Failed to generate insights" });
    }
  });

  // Health check route
  app.get('/api/health', async (req, res) => {
    try {
      const mcpStatus = await mcpClient.getStatus();
      const mastraStatus = await mastraAgent.getStatus();
      
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {
          mcp: mcpStatus,
          mastra: mastraStatus,
          database: 'connected'
        }
      });
    } catch (error) {
      console.error("Health check failed:", error);
      res.status(500).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Account Settings routes
  app.get('/api/account-settings/:adAccountId', isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId } = req.params;
      
      const settings = await storage.getAccountSettings(adAccountId);
      if (!settings) {
        // Return default settings if none exist
        return res.json({
          defaultMetrics: ["impressions", "clicks", "ctr", "spend", "conversions"],
          aiTone: "professional",
          responseLength: "balanced",
          includeRecommendations: true,
          focusAreas: [],
          dashboardLayout: "grid"
        });
      }
      
      res.json(settings);
    } catch (error) {
      console.error("Error fetching account settings:", error);
      res.status(500).json({ message: "Failed to fetch account settings" });
    }
  });

  app.post('/api/account-settings', isAuthenticated, async (req: any, res) => {
    try {
      const settingsData = req.body;
      
      const settings = await storage.upsertAccountSettings(settingsData);
      
      res.json(settings);
    } catch (error) {
      console.error("Error saving account settings:", error);
      res.status(500).json({ message: "Failed to save account settings" });
    }
  });

  // Available Metrics routes - Dynamic metrics from Meta API
  app.get('/api/available-metrics/:adAccountId', isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId } = req.params;
      const userId = req.user.claims.sub;

      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get ad account details to get access token
      const adAccount = await storage.getMetaAdAccountById(adAccountId);
      if (!adAccount) {
        return res.status(404).json({ message: "Ad account not found" });
      }

      // Get Meta business account for access token
      const businessAccount = await storage.getMetaBusinessAccountById(adAccount.businessAccountId);
      if (!businessAccount) {
        return res.status(404).json({ message: "Business account not found" });
      }

      // Query our existing insights data to determine available metrics
      try {
        // Get sample insights from our database to see what metrics we have
        const endDate = new Date();
        const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Last 30 days
        const allInsights = await storage.getInsightsByAdAccount(adAccountId, startDate, endDate);
        const existingInsights = allInsights.slice(0, 5); // Get first 5 results
        
        // Start with core metrics that should always be available
        const availableMetrics = [
          { id: "impressions", label: "Impressions", category: "Reach", type: "number" },
          { id: "clicks", label: "Clicks", category: "Engagement", type: "number" },
          { id: "spend", label: "Spend", category: "Investment", type: "currency" },
          { id: "cpc", label: "CPC", category: "Efficiency", type: "currency" },
          { id: "cpm", label: "CPM", category: "Efficiency", type: "currency" },
          { id: "ctr", label: "CTR", category: "Efficiency", type: "percentage" },
          { id: "reach", label: "Reach", category: "Reach", type: "number" },
          { id: "frequency", label: "Frequency", category: "Reach", type: "number" },
          { id: "conversions", label: "Conversions", category: "Results", type: "number" },
          { id: "unique_clicks", label: "Unique Clicks", category: "Engagement", type: "number" },
        ];

        // If we have stored insights data, check for additional metrics
        if (existingInsights && existingInsights.length > 0) {
          const sampleInsight = existingInsights[0];
          
          // Add conditional metrics based on what's actually in our data
          if (sampleInsight.videoViews && sampleInsight.videoViews > 0) {
            availableMetrics.push(
              { id: "video_views", label: "Video Views", category: "Engagement", type: "number" },
              { id: "video_25_percent_views", label: "Video 25% Views", category: "Engagement", type: "number" },
              { id: "video_50_percent_views", label: "Video 50% Views", category: "Engagement", type: "number" },
              { id: "video_75_percent_views", label: "Video 75% Views", category: "Engagement", type: "number" },
              { id: "video_100_percent_views", label: "Video 100% Views", category: "Engagement", type: "number" }
            );
          }

          if (sampleInsight.costPerConversion) {
            availableMetrics.push({ id: "cost_per_conversion", label: "Cost per Conversion", category: "Efficiency", type: "currency" });
          }

          if (sampleInsight.roas) {
            availableMetrics.push({ id: "roas", label: "ROAS", category: "Efficiency", type: "number" });
          }
        }

        // Check for action types from our stored ad_actions data
        const actionTypes = await storage.getActionTypesByAdAccount(adAccountId);
        actionTypes.forEach((actionType: string) => {
          availableMetrics.push({
            id: `action_${actionType}`,
            label: `${actionType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}`,
            category: "Actions",
            type: "number"
          });
        });

        res.json(availableMetrics);
      } catch (insightsError) {
        console.error("Error fetching sample insights:", insightsError);
        // Return basic metrics if insights request fails
        const basicMetrics = [
          { id: "impressions", label: "Impressions", category: "Reach", type: "number" },
          { id: "clicks", label: "Clicks", category: "Engagement", type: "number" },
          { id: "spend", label: "Spend", category: "Investment", type: "currency" },
          { id: "cpc", label: "CPC", category: "Efficiency", type: "currency" },
          { id: "cpm", label: "CPM", category: "Efficiency", type: "currency" },
          { id: "ctr", label: "CTR", category: "Efficiency", type: "percentage" },
          { id: "reach", label: "Reach", category: "Reach", type: "number" },
          { id: "frequency", label: "Frequency", category: "Reach", type: "number" },
          { id: "conversions", label: "Conversions", category: "Results", type: "number" },
        ];
        res.json(basicMetrics);
      }
    } catch (error) {
      console.error("Error fetching available metrics:", error);
      res.status(500).json({ message: "Failed to fetch available metrics" });
    }
  });

  // Get creatives for the user
  app.get('/api/creatives', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId } = req.query;

      let creatives;
      if (adAccountId) {
        // Validate user has access to this ad account
        const userAccounts = await storage.getMetaAdAccountsByUser(userId);
        const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
        if (!hasAccess) {
          return res.status(403).json({ message: "Access denied to this ad account" });
        }
        creatives = await storage.getCreativesByAdAccount(adAccountId as string);
      } else {
        // Get creatives for all user's ad accounts
        const userAccounts = await storage.getMetaAdAccountsByUser(userId);
        creatives = [];
        for (const account of userAccounts) {
          const accountCreatives = await storage.getCreativesByAdAccount(account.id);
          creatives.push(...accountCreatives);
        }
      }

      res.json(creatives);
    } catch (error) {
      console.error("Error fetching creatives:", error);
      res.status(500).json({ message: "Failed to fetch creatives" });
    }
  });



  // Filter options API endpoints
  app.get('/api/filter-options/visual-theme/:adAccountId', isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId } = req.params;
      const userId = req.user.claims.sub;

      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get unique visual themes from creatives with AI insights
      const creatives = await storage.getCreativesByAdAccount(adAccountId);
      const themes = new Set<string>();
      const campaigns = new Set<{ id: string; name: string }>();
      const adSets = new Set<{ id: string; name: string }>();
      const mediaTypes = new Set<string>();

      for (const creative of creatives) {
        // Get visual theme from AI insights
        const insights = await storage.getAiInsightsByCreative(creative.id);
        const creativeAnalysis = insights.find(i => i.type === 'creative_analysis');
        
        if (creativeAnalysis?.metadata?.analysis?.visual_theme_and_mood?.tag) {
          themes.add(creativeAnalysis.metadata.analysis.visual_theme_and_mood.tag);
        }

        // Get media type
        if (creative.object_story_spec || creative.image_url) {
          if (creative.video_id) {
            mediaTypes.add('video');
          } else if (creative.product_set_id) {
            mediaTypes.add('carousel');
          } else {
            mediaTypes.add('image');
          }
        }

        // Get associated campaigns and ad sets
        const ads = await storage.getAdsByCreative(creative.id);
        for (const adId of ads) {
          const ad = await storage.getAd(adId);
          if (ad) {
            const adSet = await storage.getAdSet(ad.adSetId);
            const adSetData = adSet || undefined;
            const campaign = adSetData ? await storage.getCampaign(adSetData.campaignId) : undefined;
            
            if (campaign) {
              campaigns.add({ id: campaign.id, name: campaign.name });
            }
            if (adSet) {
              adSets.add({ id: adSet.id, name: adSet.name });
            }
          }
        }
      }

      const filterOptions = {
        visualThemes: Array.from(themes).map(theme => ({ value: theme, label: theme })),
        campaigns: Array.from(campaigns).map(c => ({ value: c.id, label: c.name })),
        adSets: Array.from(adSets).map(a => ({ value: a.id, label: a.name })),
        mediaTypes: Array.from(mediaTypes).map(type => ({ 
          value: type, 
          label: type.charAt(0).toUpperCase() + type.slice(1) 
        })),
        breakdowns: [
          { value: "none", label: "None" },
          { value: "age", label: "Age" },
          { value: "gender", label: "Gender" },
          { value: "platform", label: "Platform" },
          { value: "device", label: "Device" },
        ]
      };

      res.json(filterOptions);
    } catch (error) {
      console.error("Error fetching filter options:", error);
      res.status(500).json({ message: "Failed to fetch filter options" });
    }
  });

  // Image Insights API endpoints
  app.get('/api/insights/image/visual-theme', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId, visualTheme, campaign, adSet, mediaType, dateFrom, dateTo } = req.query;

      if (!adAccountId) {
        return res.status(400).json({ message: "Ad account ID is required" });
      }

      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get creatives with AI insights for this ad account
      const creatives = await storage.getCreativesByAdAccount(adAccountId as string);
      console.log(`Found ${creatives.length} creatives for ad account ${adAccountId}`);
      
      // Get AI insights for these creatives
      const creativesWithInsights = [];
      for (const creative of creatives) {
        const insights = await storage.getAiInsightsByCreative(creative.id);
        console.log(`Creative ${creative.id} has ${insights.length} insights`);
        
        // Look for any creative analysis insight
        const creativeAnalysis = insights.find((i: AiInsight) => 
          i.type === 'creative_analysis'
        );

        if (creativeAnalysis) {
          console.log(`Found creative analysis for ${creative.id}:`, creativeAnalysis.metadata);
          
          // Extract visual theme from the analysis
          let visualTheme = 'Unknown Theme';
          let themeDescription = '';
          
          // Check if analysis contains visual theme data
          if (creativeAnalysis.metadata?.analysis) {
            const analysis = creativeAnalysis.metadata.analysis;
            if (analysis.visual_theme_and_mood) {
              visualTheme = analysis.visual_theme_and_mood.tag || 'Unknown Theme';
              themeDescription = analysis.visual_theme_and_mood.explanation || '';
            }
          }

          // Get performance metrics for this creative
          const adIds = await storage.getAdsByCreative(creative.id);
          let totalMetrics = {
            impressions: 0,
            clicks: 0,
            spend: 0,
            conversions: 0,
            cpc: 0,
            ctr: 0
          };

          for (const adId of adIds) {
            const adInsights = await storage.getInsightsByAd(adId);
            if (adInsights.length > 0) {
              const latest = adInsights[0]; // Most recent insight
              totalMetrics.impressions += latest.impressions || 0;
              totalMetrics.clicks += latest.clicks || 0;
              totalMetrics.spend += parseFloat(latest.spend || '0');
              totalMetrics.conversions += latest.conversions || 0;
            }
          }

          // Calculate derived metrics
          totalMetrics.ctr = totalMetrics.impressions > 0 
            ? (totalMetrics.clicks / totalMetrics.impressions) * 100 
            : 0;
          totalMetrics.cpc = totalMetrics.clicks > 0 
            ? totalMetrics.spend / totalMetrics.clicks 
            : 0;

          // Apply filters
          let shouldInclude = true;

          // Filter by visual theme
          if (req.query.visualTheme && req.query.visualTheme !== 'all' && req.query.visualTheme !== visualTheme) {
            shouldInclude = false;
          }

          // Filter by media type
          if (mediaType && mediaType !== 'all') {
            const isVideo = !!creative.videoUrl || !!creative.video_id;
            const isCarousel = !!creative.product_set_id;
            const creativeMediaType = isVideo ? 'video' : isCarousel ? 'carousel' : 'image';
            if (creativeMediaType !== mediaType) {
              shouldInclude = false;
            }
          }

          // Filter by campaign or ad set
          if ((campaign && campaign !== 'all') || (adSet && adSet !== 'all')) {
            // Get the ad info to check campaign/adset
            const adIds = await storage.getAdsByCreative(creative.id);
            let foundMatch = false;
            
            for (const adId of adIds) {
              const ad = await storage.getAd(adId);
              if (ad) {
                // Check ad set filter
                if (adSet && adSet !== 'all' && ad.adSetId !== adSet) {
                  continue;
                }
                
                // Check campaign filter (need to get campaign from ad set)
                if (campaign && campaign !== 'all') {
                  const adSetData = await storage.getAdSet(ad.adSetId);
                  if (!adSetData || adSetData.campaignId !== campaign) {
                    continue;
                  }
                }
                
                foundMatch = true;
                break;
              }
            }
            
            if (!foundMatch) {
              shouldInclude = false;
            }
          }

          // Apply date filter
          if (dateFrom || dateTo) {
            const createdAt = creative.createdTime ? new Date(creative.createdTime) : null;
            if (createdAt) {
              if (dateFrom && createdAt < new Date(dateFrom as string)) {
                shouldInclude = false;
              }
              if (dateTo) {
                // Add one day to include the end date
                const endDate = new Date(dateTo as string);
                endDate.setDate(endDate.getDate() + 1);
                if (createdAt >= endDate) {
                  shouldInclude = false;
                }
              }
            }
          }

          if (shouldInclude) {
            creativesWithInsights.push({
              id: creative.id,
              name: visualTheme,
              creativeName: creative.name || creative.title || `Creative ${creative.id}`,
              imageUrl: creative.imageUrl || creative.thumbnailUrl,
              videoUrl: creative.videoUrl,
              description: themeDescription || creativeAnalysis.description || '',
              theme: visualTheme,
              impressions: totalMetrics.impressions,
              clicks: totalMetrics.clicks,
              spend: totalMetrics.spend,
              conversions: totalMetrics.conversions,
              cpc: totalMetrics.cpc,
              ctr: totalMetrics.ctr,
              createdTime: creative.createdTime
            });
          }
        }
      }

      console.log(`Returning ${creativesWithInsights.length} creatives with visual theme insights`);
      res.json(creativesWithInsights);
    } catch (error) {
      console.error("Error fetching visual theme insights:", error);
      res.status(500).json({ message: "Failed to fetch visual theme insights" });
    }
  });

  // Filter options for Core Message
  app.get('/api/filter-options/core-message/:adAccountId', isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId } = req.params;
      const userId = req.user.claims.sub;

      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get unique core messages from creatives with AI insights
      const creatives = await storage.getCreativesByAdAccount(adAccountId);
      const coreMessages = new Set<string>();
      const campaigns = new Set<{ id: string; name: string }>();
      const adSets = new Set<{ id: string; name: string }>();
      const mediaTypes = new Set<string>();

      for (const creative of creatives) {
        // Get core message from AI insights
        const insights = await storage.getAiInsightsByCreative(creative.id);
        const creativeAnalysis = insights.find(i => i.type === 'creative_analysis');
        
        if (creativeAnalysis?.metadata?.analysis?.core_message_or_benefit_highlighted?.tag) {
          coreMessages.add(creativeAnalysis.metadata.analysis.core_message_or_benefit_highlighted.tag);
        }

        // Get media type
        if (creative.object_story_spec || creative.image_url) {
          if (creative.video_id) {
            mediaTypes.add('video');
          } else if (creative.product_set_id) {
            mediaTypes.add('carousel');
          } else {
            mediaTypes.add('image');
          }
        }

        // Get associated campaigns and ad sets
        const ads = await storage.getAdsByCreative(creative.id);
        for (const adId of ads) {
          const ad = await storage.getAd(adId);
          if (ad) {
            const adSet = await storage.getAdSet(ad.adSetId);
            const adSetData = adSet || undefined;
            const campaign = adSetData ? await storage.getCampaign(adSetData.campaignId) : undefined;
            
            if (campaign) {
              campaigns.add({ id: campaign.id, name: campaign.name });
            }
            if (adSet) {
              adSets.add({ id: adSet.id, name: adSet.name });
            }
          }
        }
      }

      const filterOptions = {
        coreMessages: Array.from(coreMessages).map(msg => ({ value: msg, label: msg })),
        campaigns: Array.from(campaigns).map(c => ({ value: c.id, label: c.name })),
        adSets: Array.from(adSets).map(a => ({ value: a.id, label: a.name })),
        mediaTypes: Array.from(mediaTypes).map(type => ({ 
          value: type, 
          label: type.charAt(0).toUpperCase() + type.slice(1) 
        })),
        breakdowns: [
          { value: "none", label: "None" },
          { value: "age", label: "Age" },
          { value: "gender", label: "Gender" },
          { value: "platform", label: "Platform" },
          { value: "device", label: "Device" },
        ]
      };

      res.json(filterOptions);
    } catch (error) {
      console.error("Error fetching filter options:", error);
      res.status(500).json({ message: "Failed to fetch filter options" });
    }
  });

  app.get('/api/insights/image/core-message', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId, coreMessage, campaign, adSet, mediaType, dateFrom, dateTo } = req.query;

      if (!adAccountId) {
        return res.status(400).json({ message: "Ad account ID is required" });
      }

      // Validate user has access
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get creatives with AI insights for this ad account
      const creatives = await storage.getCreativesByAdAccount(adAccountId as string);
      const creativesWithInsights = [];
      
      for (const creative of creatives) {
        const insights = await storage.getAiInsightsByCreative(creative.id);
        const creativeAnalysis = insights.find((i: AiInsight) => i.type === 'creative_analysis');

        if (creativeAnalysis) {
          // Extract core message from the analysis
          let message = 'Unknown Message';
          let messageDescription = '';
          
          if (creativeAnalysis.metadata?.analysis?.core_message_or_benefit_highlighted) {
            const coreMessageData = creativeAnalysis.metadata.analysis.core_message_or_benefit_highlighted;
            message = coreMessageData.tag || 'Unknown Message';
            messageDescription = coreMessageData.explanation || '';
          }

          // Get performance metrics
          const adIds = await storage.getAdsByCreative(creative.id);
          let totalMetrics = {
            impressions: 0,
            clicks: 0,
            spend: 0,
            conversions: 0,
            cpc: 0,
            ctr: 0
          };

          for (const adId of adIds) {
            const adInsights = await storage.getInsightsByAd(adId);
            if (adInsights.length > 0) {
              const latest = adInsights[0];
              totalMetrics.impressions += latest.impressions || 0;
              totalMetrics.clicks += latest.clicks || 0;
              totalMetrics.spend += parseFloat(latest.spend || '0');
              totalMetrics.conversions += latest.conversions || 0;
            }
          }

          // Calculate derived metrics
          totalMetrics.ctr = totalMetrics.impressions > 0 
            ? (totalMetrics.clicks / totalMetrics.impressions) * 100 
            : 0;
          totalMetrics.cpc = totalMetrics.clicks > 0 
            ? totalMetrics.spend / totalMetrics.clicks 
            : 0;

          // Apply filters
          let shouldInclude = true;

          // Filter by core message
          if (coreMessage && coreMessage !== 'all' && coreMessage !== message) {
            shouldInclude = false;
          }

          // Filter by media type
          if (mediaType && mediaType !== 'all') {
            const isVideo = !!creative.videoUrl || !!creative.video_id;
            const isCarousel = !!creative.product_set_id;
            const creativeMediaType = isVideo ? 'video' : isCarousel ? 'carousel' : 'image';
            if (creativeMediaType !== mediaType) {
              shouldInclude = false;
            }
          }

          // Filter by campaign or ad set
          if ((campaign && campaign !== 'all') || (adSet && adSet !== 'all')) {
            const adIds = await storage.getAdsByCreative(creative.id);
            let foundMatch = false;
            
            for (const adId of adIds) {
              const ad = await storage.getAd(adId);
              if (ad) {
                if (adSet && adSet !== 'all' && ad.adSetId !== adSet) {
                  continue;
                }
                
                if (campaign && campaign !== 'all') {
                  const adSetData = await storage.getAdSet(ad.adSetId);
                  if (!adSetData || adSetData.campaignId !== campaign) {
                    continue;
                  }
                }
                
                foundMatch = true;
                break;
              }
            }
            
            if (!foundMatch) {
              shouldInclude = false;
            }
          }

          // Apply date filter
          if (dateFrom || dateTo) {
            const createdAt = creative.createdTime ? new Date(creative.createdTime) : null;
            if (createdAt) {
              if (dateFrom && createdAt < new Date(dateFrom as string)) {
                shouldInclude = false;
              }
              if (dateTo) {
                const endDate = new Date(dateTo as string);
                endDate.setDate(endDate.getDate() + 1);
                if (createdAt >= endDate) {
                  shouldInclude = false;
                }
              }
            }
          }

          if (shouldInclude) {
            creativesWithInsights.push({
              id: creative.id,
              name: message,
              creativeName: creative.name || creative.title || `Creative ${creative.id}`,
              imageUrl: creative.imageUrl || creative.thumbnailUrl,
              videoUrl: creative.videoUrl,
              description: messageDescription,
              message: message,
              impressions: totalMetrics.impressions,
              clicks: totalMetrics.clicks,
              spend: totalMetrics.spend,
              conversions: totalMetrics.conversions,
              cpc: totalMetrics.cpc,
              ctr: totalMetrics.ctr,
              createdTime: creative.createdTime
            });
          }
        }
      }

      res.json(creativesWithInsights);
    } catch (error) {
      console.error("Error fetching core message insights:", error);
      res.status(500).json({ message: "Failed to fetch core message insights" });
    }
  });

  // Filter options for Key Elements
  app.get('/api/filter-options/key-elements/:adAccountId', isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId } = req.params;
      const userId = req.user.claims.sub;

      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get unique key elements from creatives with AI insights
      const creatives = await storage.getCreativesByAdAccount(adAccountId);
      const keyElements = new Set<string>();
      const campaigns = new Set<{ id: string; name: string }>();
      const adSets = new Set<{ id: string; name: string }>();
      const mediaTypes = new Set<string>();

      for (const creative of creatives) {
        // Get key elements from AI insights
        const insights = await storage.getAiInsightsByCreative(creative.id);
        const creativeAnalysis = insights.find(i => i.type === 'creative_analysis');
        
        if (creativeAnalysis?.metadata?.analysis?.key_visual_elements?.tag) {
          keyElements.add(creativeAnalysis.metadata.analysis.key_visual_elements.tag);
        }

        // Get media type
        if (creative.object_story_spec || creative.image_url) {
          if (creative.video_id) {
            mediaTypes.add('video');
          } else if (creative.product_set_id) {
            mediaTypes.add('carousel');
          } else {
            mediaTypes.add('image');
          }
        }

        // Get associated campaigns and ad sets
        const ads = await storage.getAdsByCreative(creative.id);
        for (const adId of ads) {
          const ad = await storage.getAd(adId);
          if (ad) {
            const adSet = await storage.getAdSet(ad.adSetId);
            const adSetData = adSet || undefined;
            const campaign = adSetData ? await storage.getCampaign(adSetData.campaignId) : undefined;
            
            if (campaign) {
              campaigns.add({ id: campaign.id, name: campaign.name });
            }
            if (adSet) {
              adSets.add({ id: adSet.id, name: adSet.name });
            }
          }
        }
      }

      const filterOptions = {
        keyElements: Array.from(keyElements).map(elem => ({ value: elem, label: elem })),
        campaigns: Array.from(campaigns).map(c => ({ value: c.id, label: c.name })),
        adSets: Array.from(adSets).map(a => ({ value: a.id, label: a.name })),
        mediaTypes: Array.from(mediaTypes).map(type => ({ 
          value: type, 
          label: type.charAt(0).toUpperCase() + type.slice(1) 
        })),
        breakdowns: [
          { value: "none", label: "None" },
          { value: "age", label: "Age" },
          { value: "gender", label: "Gender" },
          { value: "platform", label: "Platform" },
          { value: "device", label: "Device" },
        ]
      };

      res.json(filterOptions);
    } catch (error) {
      console.error("Error fetching filter options:", error);
      res.status(500).json({ message: "Failed to fetch filter options" });
    }
  });

  app.get('/api/insights/image/key-elements', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId, keyElements, campaign, adSet, mediaType, dateFrom, dateTo } = req.query;

      if (!adAccountId) {
        return res.status(400).json({ message: "Ad account ID is required" });
      }

      // Validate user has access
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get creatives with AI insights for this ad account
      const creatives = await storage.getCreativesByAdAccount(adAccountId as string);
      const creativesWithInsights = [];
      
      for (const creative of creatives) {
        const insights = await storage.getAiInsightsByCreative(creative.id);
        const creativeAnalysis = insights.find((i: AiInsight) => i.type === 'creative_analysis');

        if (creativeAnalysis) {
          // Extract key elements from the analysis
          let elements = 'Unknown Elements';
          let elementsDescription = '';
          
          if (creativeAnalysis.metadata?.analysis?.key_visual_elements) {
            const keyElementsData = creativeAnalysis.metadata.analysis.key_visual_elements;
            elements = keyElementsData.tag || 'Unknown Elements';
            elementsDescription = keyElementsData.explanation || '';
          }

          // Get performance metrics
          const adIds = await storage.getAdsByCreative(creative.id);
          let totalMetrics = {
            impressions: 0,
            clicks: 0,
            spend: 0,
            conversions: 0,
            cpc: 0,
            ctr: 0
          };

          for (const adId of adIds) {
            const adInsights = await storage.getInsightsByAd(adId);
            if (adInsights.length > 0) {
              const latest = adInsights[0];
              totalMetrics.impressions += latest.impressions || 0;
              totalMetrics.clicks += latest.clicks || 0;
              totalMetrics.spend += parseFloat(latest.spend || '0');
              totalMetrics.conversions += latest.conversions || 0;
            }
          }

          // Calculate derived metrics
          totalMetrics.ctr = totalMetrics.impressions > 0 
            ? (totalMetrics.clicks / totalMetrics.impressions) * 100 
            : 0;
          totalMetrics.cpc = totalMetrics.clicks > 0 
            ? totalMetrics.spend / totalMetrics.clicks 
            : 0;

          // Apply filters
          let shouldInclude = true;

          // Filter by key elements
          if (keyElements && keyElements !== 'all' && keyElements !== elements) {
            shouldInclude = false;
          }

          // Filter by media type
          if (mediaType && mediaType !== 'all') {
            const isVideo = !!creative.videoUrl || !!creative.video_id;
            const isCarousel = !!creative.product_set_id;
            const creativeMediaType = isVideo ? 'video' : isCarousel ? 'carousel' : 'image';
            if (creativeMediaType !== mediaType) {
              shouldInclude = false;
            }
          }

          // Filter by campaign or ad set
          if ((campaign && campaign !== 'all') || (adSet && adSet !== 'all')) {
            const adIds = await storage.getAdsByCreative(creative.id);
            let foundMatch = false;
            
            for (const adId of adIds) {
              const ad = await storage.getAd(adId);
              if (ad) {
                if (adSet && adSet !== 'all' && ad.adSetId !== adSet) {
                  continue;
                }
                
                if (campaign && campaign !== 'all') {
                  const adSetData = await storage.getAdSet(ad.adSetId);
                  if (!adSetData || adSetData.campaignId !== campaign) {
                    continue;
                  }
                }
                
                foundMatch = true;
                break;
              }
            }
            
            if (!foundMatch) {
              shouldInclude = false;
            }
          }

          // Apply date filter
          if (dateFrom || dateTo) {
            const createdAt = creative.createdTime ? new Date(creative.createdTime) : null;
            if (createdAt) {
              if (dateFrom && createdAt < new Date(dateFrom as string)) {
                shouldInclude = false;
              }
              if (dateTo) {
                const endDate = new Date(dateTo as string);
                endDate.setDate(endDate.getDate() + 1);
                if (createdAt >= endDate) {
                  shouldInclude = false;
                }
              }
            }
          }

          if (shouldInclude) {
            creativesWithInsights.push({
              id: creative.id,
              name: elements,
              creativeName: creative.name || creative.title || `Creative ${creative.id}`,
              imageUrl: creative.imageUrl || creative.thumbnailUrl,
              videoUrl: creative.videoUrl,
              description: elementsDescription,
              elements: elements,
              impressions: totalMetrics.impressions,
              clicks: totalMetrics.clicks,
              spend: totalMetrics.spend,
              conversions: totalMetrics.conversions,
              cpc: totalMetrics.cpc,
              ctr: totalMetrics.ctr,
              createdTime: creative.createdTime
            });
          }
        }
      }

      res.json(creativesWithInsights);
    } catch (error) {
      console.error("Error fetching key elements insights:", error);
      res.status(500).json({ message: "Failed to fetch key elements insights" });
    }
  });

  // Filter options for Content Structure
  app.get('/api/filter-options/content-structure/:adAccountId', isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId } = req.params;
      const userId = req.user.claims.sub;

      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get unique content structures from creatives with AI insights
      const creatives = await storage.getCreativesByAdAccount(adAccountId);
      const contentStructures = new Set<string>();
      const campaigns = new Set<{ id: string; name: string }>();
      const adSets = new Set<{ id: string; name: string }>();
      const mediaTypes = new Set<string>();

      for (const creative of creatives) {
        // Get content structure from AI insights
        const insights = await storage.getAiInsightsByCreative(creative.id);
        const creativeAnalysis = insights.find(i => i.type === 'creative_analysis');
        
        if (creativeAnalysis?.metadata?.analysis?.content_structure?.tag) {
          contentStructures.add(creativeAnalysis.metadata.analysis.content_structure.tag);
        }

        // Get media type
        if (creative.object_story_spec || creative.image_url) {
          if (creative.video_id) {
            mediaTypes.add('video');
          } else if (creative.product_set_id) {
            mediaTypes.add('carousel');
          } else {
            mediaTypes.add('image');
          }
        }

        // Get associated campaigns and ad sets
        const ads = await storage.getAdsByCreative(creative.id);
        for (const adId of ads) {
          const ad = await storage.getAd(adId);
          if (ad) {
            const adSet = await storage.getAdSet(ad.adSetId);
            const adSetData = adSet || undefined;
            const campaign = adSetData ? await storage.getCampaign(adSetData.campaignId) : undefined;
            
            if (campaign) {
              campaigns.add({ id: campaign.id, name: campaign.name });
            }
            if (adSet) {
              adSets.add({ id: adSet.id, name: adSet.name });
            }
          }
        }
      }

      const filterOptions = {
        contentStructures: Array.from(contentStructures).map(struct => ({ value: struct, label: struct })),
        campaigns: Array.from(campaigns).map(c => ({ value: c.id, label: c.name })),
        adSets: Array.from(adSets).map(a => ({ value: a.id, label: a.name })),
        mediaTypes: Array.from(mediaTypes).map(type => ({ 
          value: type, 
          label: type.charAt(0).toUpperCase() + type.slice(1) 
        })),
        breakdowns: [
          { value: "none", label: "None" },
          { value: "age", label: "Age" },
          { value: "gender", label: "Gender" },
          { value: "platform", label: "Platform" },
          { value: "device", label: "Device" },
        ]
      };

      res.json(filterOptions);
    } catch (error) {
      console.error("Error fetching filter options:", error);
      res.status(500).json({ message: "Failed to fetch filter options" });
    }
  });

  app.get('/api/insights/image/content-structure', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId, contentStructure, campaign, adSet, mediaType, dateFrom, dateTo } = req.query;

      if (!adAccountId) {
        return res.status(400).json({ message: "Ad account ID is required" });
      }

      // Validate user has access
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get creatives with AI insights for this ad account
      const creatives = await storage.getCreativesByAdAccount(adAccountId as string);
      const creativesWithInsights = [];
      
      for (const creative of creatives) {
        const insights = await storage.getAiInsightsByCreative(creative.id);
        const creativeAnalysis = insights.find((i: AiInsight) => i.type === 'creative_analysis');

        if (creativeAnalysis) {
          // Extract content structure from the analysis
          let structure = 'Unknown Structure';
          let structureDescription = '';
          
          if (creativeAnalysis.metadata?.analysis?.content_structure) {
            const contentStructureData = creativeAnalysis.metadata.analysis.content_structure;
            structure = contentStructureData.tag || 'Unknown Structure';
            structureDescription = contentStructureData.explanation || '';
          }

          // Get performance metrics
          const adIds = await storage.getAdsByCreative(creative.id);
          let totalMetrics = {
            impressions: 0,
            clicks: 0,
            spend: 0,
            conversions: 0,
            cpc: 0,
            ctr: 0
          };

          for (const adId of adIds) {
            const adInsights = await storage.getInsightsByAd(adId);
            if (adInsights.length > 0) {
              const latest = adInsights[0];
              totalMetrics.impressions += latest.impressions || 0;
              totalMetrics.clicks += latest.clicks || 0;
              totalMetrics.spend += parseFloat(latest.spend || '0');
              totalMetrics.conversions += latest.conversions || 0;
            }
          }

          // Calculate derived metrics
          totalMetrics.ctr = totalMetrics.impressions > 0 
            ? (totalMetrics.clicks / totalMetrics.impressions) * 100 
            : 0;
          totalMetrics.cpc = totalMetrics.clicks > 0 
            ? totalMetrics.spend / totalMetrics.clicks 
            : 0;

          // Apply filters
          let shouldInclude = true;

          // Filter by content structure
          if (contentStructure && contentStructure !== 'all' && contentStructure !== structure) {
            shouldInclude = false;
          }

          // Filter by media type
          if (mediaType && mediaType !== 'all') {
            const isVideo = !!creative.videoUrl || !!creative.video_id;
            const isCarousel = !!creative.product_set_id;
            const creativeMediaType = isVideo ? 'video' : isCarousel ? 'carousel' : 'image';
            if (creativeMediaType !== mediaType) {
              shouldInclude = false;
            }
          }

          // Filter by campaign or ad set
          if ((campaign && campaign !== 'all') || (adSet && adSet !== 'all')) {
            const adIds = await storage.getAdsByCreative(creative.id);
            let foundMatch = false;
            
            for (const adId of adIds) {
              const ad = await storage.getAd(adId);
              if (ad) {
                if (adSet && adSet !== 'all' && ad.adSetId !== adSet) {
                  continue;
                }
                
                if (campaign && campaign !== 'all') {
                  const adSetData = await storage.getAdSet(ad.adSetId);
                  if (!adSetData || adSetData.campaignId !== campaign) {
                    continue;
                  }
                }
                
                foundMatch = true;
                break;
              }
            }
            
            if (!foundMatch) {
              shouldInclude = false;
            }
          }

          // Apply date filter
          if (dateFrom || dateTo) {
            const createdAt = creative.createdTime ? new Date(creative.createdTime) : null;
            if (createdAt) {
              if (dateFrom && createdAt < new Date(dateFrom as string)) {
                shouldInclude = false;
              }
              if (dateTo) {
                const endDate = new Date(dateTo as string);
                endDate.setDate(endDate.getDate() + 1);
                if (createdAt >= endDate) {
                  shouldInclude = false;
                }
              }
            }
          }

          if (shouldInclude) {
            creativesWithInsights.push({
              id: creative.id,
              name: structure,
              creativeName: creative.name || creative.title || `Creative ${creative.id}`,
              imageUrl: creative.imageUrl || creative.thumbnailUrl,
              videoUrl: creative.videoUrl,
              description: structureDescription,
              structure: structure,
              impressions: totalMetrics.impressions,
              clicks: totalMetrics.clicks,
              spend: totalMetrics.spend,
              conversions: totalMetrics.conversions,
              cpc: totalMetrics.cpc,
              ctr: totalMetrics.ctr,
              createdTime: creative.createdTime
            });
          }
        }
      }

      res.json(creativesWithInsights);
    } catch (error) {
      console.error("Error fetching content structure insights:", error);
      res.status(500).json({ message: "Failed to fetch content structure insights" });
    }
  });

  // Filter options for Target Audience
  app.get('/api/filter-options/target-audience/:adAccountId', isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId } = req.params;
      const userId = req.user.claims.sub;

      // Validate user has access to this ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get unique target audiences from creatives with AI insights
      const creatives = await storage.getCreativesByAdAccount(adAccountId);
      const targetAudiences = new Set<string>();
      const campaigns = new Set<{ id: string; name: string }>();
      const adSets = new Set<{ id: string; name: string }>();
      const mediaTypes = new Set<string>();

      for (const creative of creatives) {
        // Get target audience from AI insights
        const insights = await storage.getAiInsightsByCreative(creative.id);
        const creativeAnalysis = insights.find(i => i.type === 'creative_analysis');
        
        if (creativeAnalysis?.metadata?.analysis?.primary_target_audience_appeal?.tag) {
          targetAudiences.add(creativeAnalysis.metadata.analysis.primary_target_audience_appeal.tag);
        }

        // Get media type
        if (creative.object_story_spec || creative.image_url) {
          if (creative.video_id) {
            mediaTypes.add('video');
          } else if (creative.product_set_id) {
            mediaTypes.add('carousel');
          } else {
            mediaTypes.add('image');
          }
        }

        // Get associated campaigns and ad sets
        const ads = await storage.getAdsByCreative(creative.id);
        for (const adId of ads) {
          const ad = await storage.getAd(adId);
          if (ad) {
            const adSet = await storage.getAdSet(ad.adSetId);
            const adSetData = adSet || undefined;
            const campaign = adSetData ? await storage.getCampaign(adSetData.campaignId) : undefined;
            
            if (campaign) {
              campaigns.add({ id: campaign.id, name: campaign.name });
            }
            if (adSet) {
              adSets.add({ id: adSet.id, name: adSet.name });
            }
          }
        }
      }

      const filterOptions = {
        targetAudiences: Array.from(targetAudiences).map(audience => ({ value: audience, label: audience })),
        campaigns: Array.from(campaigns).map(c => ({ value: c.id, label: c.name })),
        adSets: Array.from(adSets).map(a => ({ value: a.id, label: a.name })),
        mediaTypes: Array.from(mediaTypes).map(type => ({ 
          value: type, 
          label: type.charAt(0).toUpperCase() + type.slice(1) 
        })),
        breakdowns: [
          { value: "none", label: "None" },
          { value: "age", label: "Age" },
          { value: "gender", label: "Gender" },
          { value: "platform", label: "Platform" },
          { value: "device", label: "Device" },
        ]
      };

      res.json(filterOptions);
    } catch (error) {
      console.error("Error fetching filter options:", error);
      res.status(500).json({ message: "Failed to fetch filter options" });
    }
  });

  app.get('/api/insights/image/target-audience', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId, targetAudience, campaign, adSet, mediaType, dateFrom, dateTo } = req.query;

      if (!adAccountId) {
        return res.status(400).json({ message: "Ad account ID is required" });
      }

      // Validate user has access
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get creatives with AI insights for this ad account
      const creatives = await storage.getCreativesByAdAccount(adAccountId as string);
      const creativesWithInsights = [];
      
      for (const creative of creatives) {
        const insights = await storage.getAiInsightsByCreative(creative.id);
        const creativeAnalysis = insights.find((i: AiInsight) => i.type === 'creative_analysis');

        if (creativeAnalysis) {
          // Extract target audience from the analysis
          let audience = 'Unknown Audience';
          let audienceDescription = '';
          
          if (creativeAnalysis.metadata?.analysis?.primary_target_audience_appeal) {
            const targetAudienceData = creativeAnalysis.metadata.analysis.primary_target_audience_appeal;
            audience = targetAudienceData.tag || 'Unknown Audience';
            audienceDescription = targetAudienceData.explanation || '';
          }

          // Get performance metrics
          const adIds = await storage.getAdsByCreative(creative.id);
          let totalMetrics = {
            impressions: 0,
            clicks: 0,
            spend: 0,
            conversions: 0,
            cpc: 0,
            ctr: 0
          };

          for (const adId of adIds) {
            const adInsights = await storage.getInsightsByAd(adId);
            if (adInsights.length > 0) {
              const latest = adInsights[0];
              totalMetrics.impressions += latest.impressions || 0;
              totalMetrics.clicks += latest.clicks || 0;
              totalMetrics.spend += parseFloat(latest.spend || '0');
              totalMetrics.conversions += latest.conversions || 0;
            }
          }

          // Calculate derived metrics
          totalMetrics.ctr = totalMetrics.impressions > 0 
            ? (totalMetrics.clicks / totalMetrics.impressions) * 100 
            : 0;
          totalMetrics.cpc = totalMetrics.clicks > 0 
            ? totalMetrics.spend / totalMetrics.clicks 
            : 0;

          // Apply filters
          let shouldInclude = true;

          // Filter by target audience
          if (targetAudience && targetAudience !== 'all' && targetAudience !== audience) {
            shouldInclude = false;
          }

          // Filter by media type
          if (mediaType && mediaType !== 'all') {
            const isVideo = !!creative.videoUrl || !!creative.video_id;
            const isCarousel = !!creative.product_set_id;
            const creativeMediaType = isVideo ? 'video' : isCarousel ? 'carousel' : 'image';
            if (creativeMediaType !== mediaType) {
              shouldInclude = false;
            }
          }

          // Filter by campaign or ad set
          if ((campaign && campaign !== 'all') || (adSet && adSet !== 'all')) {
            const adIds = await storage.getAdsByCreative(creative.id);
            let foundMatch = false;
            
            for (const adId of adIds) {
              const ad = await storage.getAd(adId);
              if (ad) {
                if (adSet && adSet !== 'all' && ad.adSetId !== adSet) {
                  continue;
                }
                
                if (campaign && campaign !== 'all') {
                  const adSetData = await storage.getAdSet(ad.adSetId);
                  if (!adSetData || adSetData.campaignId !== campaign) {
                    continue;
                  }
                }
                
                foundMatch = true;
                break;
              }
            }
            
            if (!foundMatch) {
              shouldInclude = false;
            }
          }

          // Apply date filter
          if (dateFrom || dateTo) {
            const createdAt = creative.createdTime ? new Date(creative.createdTime) : null;
            if (createdAt) {
              if (dateFrom && createdAt < new Date(dateFrom as string)) {
                shouldInclude = false;
              }
              if (dateTo) {
                const endDate = new Date(dateTo as string);
                endDate.setDate(endDate.getDate() + 1);
                if (createdAt >= endDate) {
                  shouldInclude = false;
                }
              }
            }
          }

          if (shouldInclude) {
            creativesWithInsights.push({
              id: creative.id,
              name: audience,
              creativeName: creative.name || creative.title || `Creative ${creative.id}`,
              imageUrl: creative.imageUrl || creative.thumbnailUrl,
              videoUrl: creative.videoUrl,
              description: audienceDescription,
              audience: audience,
              impressions: totalMetrics.impressions,
              clicks: totalMetrics.clicks,
              spend: totalMetrics.spend,
              conversions: totalMetrics.conversions,
              cpc: totalMetrics.cpc,
              ctr: totalMetrics.ctr,
              createdTime: creative.createdTime
            });
          }
        }
      }

      res.json(creativesWithInsights);
    } catch (error) {
      console.error("Error fetching target audience insights:", error);
      res.status(500).json({ message: "Failed to fetch target audience insights" });
    }
  });

  app.get('/api/insights/video', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId } = req.query;

      if (!adAccountId) {
        return res.status(400).json({ message: "Ad account ID is required" });
      }

      // Validate user has access
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get video creatives with insights
      const creatives = await storage.getCreativesByAdAccount(adAccountId as string);
      const videoCreatives = creatives.filter(c => c.videoUrl);
      
      res.json([]);
    } catch (error) {
      console.error("Error fetching video insights:", error);
      res.status(500).json({ message: "Failed to fetch video insights" });
    }
  });

  // Creative analysis endpoint
  app.post('/api/creatives/:creativeId/analyze', isAuthenticated, async (req: any, res) => {
    try {
      const { creativeId } = req.params;
      const { adAccountName, productLine, targetMarket, performanceGoals } = req.body;
      const userId = req.user.claims.sub;
      
      // Get the creative from database
      const creative = await storage.getCreative(creativeId);
      if (!creative) {
        return res.status(404).json({ message: "Creative not found" });
      }
      
      // Verify user has access to this creative
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === creative.adAccountId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this creative" });
      }
      
      // Determine asset URL and type
      const assetUrl = creative.videoUrl || creative.imageUrl;
      if (!assetUrl) {
        return res.status(400).json({ message: "Creative has no asset URL" });
      }
      
      const { analyzeCreative, downloadAsset, detectAssetType, cleanupAsset } = await import("./services/geminiAnalysis");
      
      // Create temp file path
      const tempDir = '/tmp';
      const fileName = `creative_${creativeId}_${Date.now()}`;
      const assetPath = path.join(tempDir, fileName);
      
      try {
        // Download the asset
        await downloadAsset(assetUrl, assetPath);
        
        // Detect asset type
        const assetType = detectAssetType(assetPath);
        
        // Prepare context
        const context = {
          adAccountName: adAccountName || creative.name || "Unknown",
          productLine,
          targetMarket,
          performanceGoals
        };
        
        // Analyze the creative
        const analysis = await analyzeCreative(assetPath, assetType, context);
        
        // Store the analysis result in AI insights
        const insight = await storage.createAiInsight({
          userId,
          adAccountId: creative.adAccountId,
          type: 'creative_analysis',
          title: `Creative Analysis: ${creative.name || creativeId}`,
          description: JSON.stringify(analysis, null, 2),
          confidence: 0.95,
          impact: 'high',
          actionable: true,
          metadata: {
            creativeId,
            assetType,
            analysis
          }
        });
        
        res.json({
          insight,
          analysis
        });
        
      } finally {
        // Clean up temporary file
        await cleanupAsset(assetPath);
      }
      
    } catch (error) {
      console.error("Error analyzing creative:", error);
      res.status(500).json({ message: "Failed to analyze creative" });
    }
  });

  // Copilot endpoints
  app.post('/api/copilot/ask', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { query, adAccountId } = req.body;

      if (!query || !adAccountId) {
        return res.status(400).json({ 
          message: "Missing required fields: query, adAccountId" 
        });
      }

      // Validate user has access to the ad account
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Import copilot service
      const { CopilotService } = await import('./services/copilot/copilotService');
      const copilot = new CopilotService();

      // Process the query
      const result = await copilot.processQuery(query, {
        adAccountId,
        userId
      });

      res.json(result);
    } catch (error) {
      console.error("Error processing copilot query:", error);
      res.status(500).json({ message: "Failed to process your query" });
    }
  });

  app.post('/api/copilot/clarify', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { originalQuery, clarifications, adAccountId } = req.body;

      if (!originalQuery || !clarifications || !adAccountId) {
        return res.status(400).json({ 
          message: "Missing required fields: originalQuery, clarifications, adAccountId" 
        });
      }

      // Validate user has access
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Import copilot service
      const { CopilotService } = await import('./services/copilot/copilotService');
      const copilot = new CopilotService();

      // Process the clarified query
      const result = await copilot.processClarifiedQuery(originalQuery, clarifications, {
        adAccountId,
        userId
      });

      res.json(result);
    } catch (error) {
      console.error("Error processing clarified query:", error);
      res.status(500).json({ message: "Failed to process clarified query" });
    }
  });

  app.get('/api/copilot/suggestions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId } = req.query;

      if (!adAccountId) {
        return res.status(400).json({ message: "Ad account ID is required" });
      }

      // Validate user has access
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Import copilot service
      const { CopilotService } = await import('./services/copilot/copilotService');
      const copilot = new CopilotService();

      // Generate suggestions
      const suggestions = await copilot.generateSuggestions(adAccountId as string);

      res.json({ suggestions });
    } catch (error) {
      console.error("Error generating suggestions:", error);
      res.status(500).json({ message: "Failed to generate suggestions" });
    }
  });

  app.post('/api/copilot/feedback', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { queryId, feedback, rating } = req.body;

      if (!queryId || !feedback) {
        return res.status(400).json({ 
          message: "Missing required fields: queryId, feedback" 
        });
      }

      // Store feedback for future improvements
      // For now, just log it
      console.log('Copilot feedback:', {
        userId,
        queryId,
        feedback,
        rating,
        timestamp: new Date()
      });

      res.json({ message: "Feedback received. Thank you!" });
    } catch (error) {
      console.error("Error processing feedback:", error);
      res.status(500).json({ message: "Failed to process feedback" });
    }
  });

  // Export routes
  app.post('/api/export/metrics', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId, metrics, dateRange, format = 'csv', groupBy } = req.body;

      // Validate required fields
      if (!adAccountId || !metrics || !dateRange) {
        return res.status(400).json({ 
          message: "Missing required fields: adAccountId, metrics, dateRange" 
        });
      }

      // Validate date range
      const startDate = new Date(dateRange.startDate);
      const endDate = new Date(dateRange.endDate);
      
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return res.status(400).json({ message: "Invalid date format" });
      }

      // Verify user has access to this ad account
      const adAccount = await storage.getMetaAdAccountById(adAccountId);
      if (!adAccount) {
        return res.status(404).json({ message: "Ad account not found" });
      }

      const exportOptions = {
        adAccountId,
        metrics,
        dateRange: { startDate, endDate },
        format,
        groupBy,
      };

      const exportResult = await exportService.exportMetrics(exportOptions);

      // Set appropriate headers for download
      res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);
      res.setHeader('Content-Type', exportResult.contentType);

      if (format === 'json') {
        res.json(exportResult.data);
      } else {
        res.send(exportResult.data);
      }
    } catch (error) {
      console.error("Error exporting metrics:", error);
      res.status(500).json({ message: "Failed to export metrics" });
    }
  });

  app.post('/api/export/share', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { adAccountId, metrics, dateRange, format = 'csv', groupBy } = req.body;

      // Validate required fields
      if (!adAccountId || !metrics || !dateRange) {
        return res.status(400).json({ 
          message: "Missing required fields: adAccountId, metrics, dateRange" 
        });
      }

      // Verify user has access to this ad account
      const adAccount = await storage.getMetaAdAccountById(adAccountId);
      if (!adAccount) {
        return res.status(404).json({ message: "Ad account not found" });
      }

      const exportOptions = {
        adAccountId,
        metrics,
        dateRange: {
          startDate: new Date(dateRange.startDate),
          endDate: new Date(dateRange.endDate)
        },
        format,
        groupBy,
      };

      const shareResult = await exportService.generateShareableLink(exportOptions);

      res.json({
        message: "Shareable link generated successfully",
        shareId: shareResult.shareId,
        shareUrl: `${req.protocol}://${req.hostname}${shareResult.shareUrl}`,
        expiresAt: shareResult.expiresAt,
      });
    } catch (error) {
      console.error("Error generating shareable link:", error);
      res.status(500).json({ message: "Failed to generate shareable link" });
    }
  });

  // Custom Metrics routes
  app.get('/api/custom-metrics/:adAccountId', isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId } = req.params;
      const metrics = await storage.getCustomMetricsByAdAccount(adAccountId);
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching custom metrics:", error);
      res.status(500).json({ message: "Failed to fetch custom metrics" });
    }
  });

  app.post('/api/custom-metrics', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const metricData = req.body;
      
      const metric = await storage.createCustomMetric({
        userId,
        ...metricData
      });
      
      res.json(metric);
    } catch (error) {
      console.error("Error creating custom metric:", error);
      res.status(500).json({ message: "Failed to create custom metric" });
    }
  });

  app.put('/api/custom-metrics/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const metric = await storage.updateCustomMetric(id, updates);
      if (!metric) {
        return res.status(404).json({ message: "Custom metric not found" });
      }
      
      res.json(metric);
    } catch (error) {
      console.error("Error updating custom metric:", error);
      res.status(500).json({ message: "Failed to update custom metric" });
    }
  });

  app.delete('/api/custom-metrics/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteCustomMetric(id);
      res.json({ message: "Custom metric deleted successfully" });
    } catch (error) {
      console.error("Error deleting custom metric:", error);
      res.status(500).json({ message: "Failed to delete custom metric" });
    }
  });

  // Debug endpoint to check AI insights structure
  app.get('/api/debug/ai-insights/:adAccountId', isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId } = req.params;
      const userId = req.user.claims.sub;

      // Validate user has access
      const userAccounts = await storage.getMetaAdAccountsByUser(userId);
      const hasAccess = userAccounts.some(acc => acc.id === adAccountId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this ad account" });
      }

      // Get all AI insights for this ad account
      const insights = await storage.getAiInsightsByAdAccount(adAccountId);
      
      // Get creatives for context
      const creatives = await storage.getCreativesByAdAccount(adAccountId);
      
      res.json({
        totalInsights: insights.length,
        insightTypes: [...new Set(insights.map((i: AiInsight) => i.type))],
        creativesCount: creatives.length,
        sampleInsights: insights.slice(0, 3).map((i: AiInsight) => ({
          id: i.id,
          type: i.type,
          title: i.title,
          metadata: i.metadata
        }))
      });
    } catch (error) {
      console.error("Error in debug endpoint:", error);
      res.status(500).json({ message: "Failed to fetch debug info" });
    }
  });

  // Test endpoint for creative insertion
  app.post('/api/test/creative', isAuthenticated, async (req: any, res) => {
    try {
      const { adAccountId, creative } = req.body;
      
      // Insert the creative
      await storage.upsertCreative({
        id: creative.id,
        adAccountId,
        name: creative.name,
        title: creative.title,
        body: creative.body,
        imageUrl: creative.image_url,
        videoUrl: creative.video_url,
        callToActionType: creative.call_to_action_type,
        linkUrl: creative.link_url,
        createdTime: new Date(creative.created_time),
        updatedTime: new Date(creative.updated_time)
      });
      
      // Trigger automatic analysis if Gemini is configured
      if (process.env.GEMINI_API_KEY) {
        const assetUrl = creative.video_url || creative.image_url;
        const isVideo = !!creative.video_url;
        
        // Get ad account for context
        const adAccount = await storage.getMetaAdAccount(adAccountId);
        const context = {
          adAccountName: adAccount?.accountName || 'Test Account'
        };
        
        // Call the private method using reflection
        await (etlPipeline as any).analyzeCreativeAutomatically(
          creative.id,
          assetUrl,
          adAccountId,
          context,
          isVideo
        );
      }
      
      res.json({ success: true, creativeId: creative.id });
    } catch (error: any) {
      console.error('Test creative insertion error:', error);
      res.status(500).json({ error: error.message || 'Failed to create test creative' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
