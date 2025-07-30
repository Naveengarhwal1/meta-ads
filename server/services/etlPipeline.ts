import { storage } from "../storage";
import { getValidAccessToken } from "./metaAuth";
import { mastraAgent } from "./mastraAgent";
import type { 
  InsertCampaign, 
  InsertAdSet, 
  InsertAd, 
  InsertCreative, 
  InsertAdInsight, 
  InsertAdAction,
  SyncJob 
} from "@shared/schema";

interface SyncOptions {
  dateStart?: string;
  dateEnd?: string;
  forceRefresh?: boolean;
}

class ETLPipeline {
  private activeSyncs = new Set<string>();

  async startSync(
    userId: string, 
    adAccountId: string, 
    syncType: 'campaigns' | 'insights' | 'creatives' | 'full_sync' = 'full_sync',
    options: SyncOptions = {}
  ): Promise<SyncJob> {
    // Check if sync is already running for this account
    const syncKey = `${adAccountId}-${syncType}`;
    if (this.activeSyncs.has(syncKey)) {
      throw new Error("Sync already in progress for this ad account and type");
    }

    // Create sync job
    const syncJob = await storage.createSyncJob({
      userId,
      adAccountId,
      jobType: syncType,
      status: 'pending',
      metadata: options,
    });

    // Start sync in background
    this.runSync(syncJob, options).catch(error => {
      console.error(`Sync job ${syncJob.id} failed:`, error);
    });

    return syncJob;
  }

  private async runSync(syncJob: SyncJob, options: SyncOptions): Promise<void> {
    const syncKey = `${syncJob.adAccountId}-${syncJob.jobType}`;
    this.activeSyncs.add(syncKey);

    try {
      // Update job status to running
      await storage.updateSyncJob(syncJob.id, {
        status: 'running',
        startedAt: new Date(),
      });

      // Get ad account and business account info
      const adAccount = await storage.getMetaAdAccount(syncJob.adAccountId);
      if (!adAccount) {
        throw new Error("Ad account not found");
      }

      // Get valid access token
      const accessToken = await getValidAccessToken(adAccount.businessAccountId);

      let recordsProcessed = 0;

      switch (syncJob.jobType) {
        case 'campaigns':
          recordsProcessed = await this.syncCampaigns(adAccount.id, adAccount.accountId, accessToken);
          break;
        case 'insights':
          recordsProcessed = await this.syncInsights(adAccount.id, adAccount.accountId, accessToken, options);
          break;
        case 'creatives':
          recordsProcessed = await this.syncCreatives(adAccount.id, adAccount.accountId, accessToken);
          break;
        case 'full_sync':
          const campaignCount = await this.syncCampaigns(adAccount.id, adAccount.accountId, accessToken);
          const creativeCount = await this.syncCreatives(adAccount.id, adAccount.accountId, accessToken);
          const insightCount = await this.syncInsights(adAccount.id, adAccount.accountId, accessToken, options);
          recordsProcessed = campaignCount + creativeCount + insightCount;
          break;
        default:
          throw new Error(`Unknown sync type: ${syncJob.jobType}`);
      }

      // Update sync status
      await storage.updateSyncJob(syncJob.id, {
        status: 'completed',
        completedAt: new Date(),
        recordsProcessed,
      });

      // Update ad account last sync time
      await storage.updateMetaAdAccount(adAccount.id, {
        lastSyncAt: new Date(),
      });

      // Generate AI insights after successful sync
      if (syncJob.jobType === 'full_sync' || syncJob.jobType === 'insights') {
        try {
          await mastraAgent.generateInsights(syncJob.userId, syncJob.adAccountId);
        } catch (error) {
          console.error("Failed to generate AI insights:", error);
          // Don't fail the sync job for AI insight errors
        }
      }

      console.log(`Sync job ${syncJob.id} completed successfully. Processed ${recordsProcessed} records.`);

    } catch (error) {
      console.error(`Sync job ${syncJob.id} failed:`, error);
      
      await storage.updateSyncJob(syncJob.id, {
        status: 'failed',
        completedAt: new Date(),
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });
    } finally {
      this.activeSyncs.delete(syncKey);
    }
  }

  private async syncCampaigns(adAccountId: string, metaAdAccountId: string, accessToken: string): Promise<number> {
    console.log(`Syncing campaigns for ad account ${adAccountId}`);
    
    try {
      // Get campaigns directly from Meta Graph API
      const response = await fetch(
        `https://graph.facebook.com/v21.0/${metaAdAccountId}/campaigns?fields=id,name,objective,status,buying_type,daily_budget,lifetime_budget,start_time,stop_time,created_time,updated_time&access_token=${accessToken}&limit=500`
      );
      
      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to fetch campaigns: ${error}`);
      }
      
      const data = await response.json();
      const campaigns = data.data || [];
      
      let processedCount = 0;
      
      for (const campaignData of campaigns) {
        try {
          // Upsert campaign
          const campaign: InsertCampaign = {
            id: campaignData.id,
            adAccountId,
            name: campaignData.name,
            status: campaignData.status,
            objective: campaignData.objective,
            buyingType: campaignData.buying_type,
            dailyBudget: campaignData.daily_budget ? campaignData.daily_budget.toString() : null,
            lifetimeBudget: campaignData.lifetime_budget ? campaignData.lifetime_budget.toString() : null,
            startTime: campaignData.start_time ? new Date(campaignData.start_time) : null,
            stopTime: campaignData.stop_time ? new Date(campaignData.stop_time) : null,
            createdTime: new Date(campaignData.created_time),
            updatedTime: new Date(campaignData.updated_time),
          };

          await storage.upsertCampaign(campaign);
          
          // Sync ad sets for this campaign
          await this.syncAdSets(campaignData.id, accessToken);
          
          processedCount++;
        } catch (error) {
          console.error(`Error syncing campaign ${campaignData.id}:`, error);
          // Continue with other campaigns
        }
      }

      console.log(`Synced ${processedCount} campaigns for ad account ${adAccountId}`);
      return processedCount;
      
    } catch (error) {
      console.error(`Error syncing campaigns for ad account ${adAccountId}:`, error);
      throw error;
    }
  }

  private async syncAdSets(campaignId: string, accessToken: string): Promise<void> {
    try {
      // Fetch ad sets using direct Meta Graph API
      const response = await fetch(`https://graph.facebook.com/v21.0/${campaignId}/adsets?fields=id,name,status,bid_strategy,daily_budget,lifetime_budget,start_time,end_time,targeting,bid_amount,created_time,updated_time&access_token=${accessToken}`);
      const data = await response.json();
      const adSets = data.data || [];
      
      for (const adSetData of adSets) {
        try {
          const adSet: InsertAdSet = {
            id: adSetData.id,
            campaignId,
            name: adSetData.name,
            status: adSetData.status,
            bidStrategy: adSetData.bid_strategy,
            dailyBudget: adSetData.daily_budget ? adSetData.daily_budget.toString() : null,
            lifetimeBudget: adSetData.lifetime_budget ? adSetData.lifetime_budget.toString() : null,
            startTime: adSetData.start_time ? new Date(adSetData.start_time) : null,
            endTime: adSetData.end_time ? new Date(adSetData.end_time) : null,
            targeting: adSetData.targeting,
            bidAmount: adSetData.bid_amount ? adSetData.bid_amount.toString() : null,
            createdTime: new Date(adSetData.created_time),
            updatedTime: new Date(adSetData.updated_time),
          };

          await storage.upsertAdSet(adSet);
          
          // Sync ads for this ad set
          await this.syncAds(adSetData.id, accessToken);
          
        } catch (error) {
          console.error(`Error syncing ad set ${adSetData.id}:`, error);
        }
      }
    } catch (error) {
      console.error(`Error syncing ad sets for campaign ${campaignId}:`, error);
    }
  }

  private async syncAds(adSetId: string, accessToken: string): Promise<void> {
    try {
      // Fetch ads using direct Meta Graph API
      const response = await fetch(`https://graph.facebook.com/v21.0/${adSetId}/ads?fields=id,name,status,creative,bid_info,targeting,created_time,updated_time&access_token=${accessToken}`);
      const data = await response.json();
      const ads = data.data || [];
      
      for (const adData of ads) {
        try {
          const ad: InsertAd = {
            id: adData.id,
            adSetId,
            name: adData.name,
            status: adData.status,
            creativeId: adData.creative?.id,
            bidInfo: adData.bid_info,
            targeting: adData.targeting,
            createdTime: new Date(adData.created_time),
            updatedTime: new Date(adData.updated_time),
          };

          await storage.upsertAd(ad);
          
        } catch (error) {
          console.error(`Error syncing ad ${adData.id}:`, error);
        }
      }
    } catch (error) {
      console.error(`Error syncing ads for ad set ${adSetId}:`, error);
    }
  }

  private async syncCreatives(adAccountId: string, metaAdAccountId: string, accessToken: string): Promise<number> {
    console.log(`Syncing creatives for ad account ${adAccountId}`);
    
    try {
      const creatives = await mcpClient.getCreatives(accessToken, metaAdAccountId);
      
      let processedCount = 0;
      
      for (const creativeData of creatives) {
        try {
          const creative: InsertCreative = {
            id: creativeData.id,
            adAccountId,
            name: creativeData.name,
            title: creativeData.title,
            body: creativeData.body,
            imageUrl: creativeData.image_url,
            videoUrl: creativeData.video_url,
            callToActionType: creativeData.call_to_action_type,
            linkUrl: creativeData.link_url,
            objectStorySpec: creativeData.object_story_spec,
            createdTime: new Date(creativeData.created_time),
            updatedTime: new Date(creativeData.updated_time),
          };

          await storage.upsertCreative(creative);
          processedCount++;
          
        } catch (error) {
          console.error(`Error syncing creative ${creativeData.id}:`, error);
        }
      }

      console.log(`Synced ${processedCount} creatives for ad account ${adAccountId}`);
      return processedCount;
      
    } catch (error) {
      console.error(`Error syncing creatives for ad account ${adAccountId}:`, error);
      throw error;
    }
  }

  private async syncInsights(
    adAccountId: string, 
    metaAdAccountId: string, 
    accessToken: string, 
    options: SyncOptions
  ): Promise<number> {
    console.log(`Syncing insights for ad account ${adAccountId}`);
    
    try {
      // Default to last 30 days if no dates specified
      const dateEnd = options.dateEnd || new Date().toISOString().split('T')[0];
      const dateStart = options.dateStart || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      // Get campaign-level insights
      const campaigns = await storage.getCampaignsByAdAccount(adAccountId);
      const campaignIds = campaigns.map(c => c.id);
      
      let processedCount = 0;

      if (campaignIds.length > 0) {
        const campaignInsights = await mcpClient.getCampaignInsights(
          accessToken, 
          metaAdAccountId, 
          campaignIds, 
          dateStart, 
          dateEnd
        );

        for (const insightData of campaignInsights) {
          try {
            await this.storeInsight(adAccountId, insightData);
            processedCount++;
          } catch (error) {
            console.error(`Error storing campaign insight:`, error);
          }
        }
      }

      // Get ad-level insights
      const ads = await storage.getAdsByAdAccount(adAccountId);
      const adIds = ads.map(a => a.id);

      if (adIds.length > 0) {
        // Process ads in batches to avoid API limits
        const batchSize = 50;
        for (let i = 0; i < adIds.length; i += batchSize) {
          const batch = adIds.slice(i, i + batchSize);
          
          try {
            const adInsights = await mcpClient.getAdInsights(
              accessToken, 
              metaAdAccountId, 
              batch, 
              dateStart, 
              dateEnd
            );

            for (const insightData of adInsights) {
              try {
                await this.storeInsight(adAccountId, insightData);
                processedCount++;
              } catch (error) {
                console.error(`Error storing ad insight:`, error);
              }
            }
          } catch (error) {
            console.error(`Error fetching insights for ad batch:`, error);
          }
        }
      }

      console.log(`Synced ${processedCount} insights for ad account ${adAccountId}`);
      return processedCount;
      
    } catch (error) {
      console.error(`Error syncing insights for ad account ${adAccountId}:`, error);
      throw error;
    }
  }

  private async storeInsight(adAccountId: string, insightData: any): Promise<void> {
    const insight: InsertAdInsight = {
      dateStart: new Date(insightData.date_start),
      dateStop: new Date(insightData.date_stop),
      adId: insightData.ad_id || null,
      adSetId: insightData.adset_id || null,
      campaignId: insightData.campaign_id || null,
      adAccountId,
      impressions: Number(insightData.impressions || 0),
      clicks: Number(insightData.clicks || 0),
      reach: Number(insightData.reach || 0),
      frequency: insightData.frequency ? insightData.frequency.toString() : null,
      spend: insightData.spend ? insightData.spend.toString() : '0',
      cpc: insightData.cpc ? insightData.cpc.toString() : null,
      cpm: insightData.cpm ? insightData.cpm.toString() : null,
      ctr: insightData.ctr ? insightData.ctr.toString() : null,
      cpp: insightData.cpp ? insightData.cpp.toString() : null,
      conversions: insightData.conversions ? insightData.conversions.toString() : '0',
      conversionValue: insightData.conversion_value ? insightData.conversion_value.toString() : '0',
      costPerConversion: insightData.cost_per_conversion ? insightData.cost_per_conversion.toString() : null,
      roas: this.calculateRoas(insightData.spend, insightData.conversion_value),
      uniqueClicks: Number(insightData.unique_clicks || 0),
      videoViews: Number(insightData.video_views || 0),
      video25PercentViews: Number(insightData.video_25_percent_complete_views || 0),
      video50PercentViews: Number(insightData.video_50_percent_complete_views || 0),
      video75PercentViews: Number(insightData.video_75_percent_complete_views || 0),
      video100PercentViews: Number(insightData.video_100_percent_complete_views || 0),
    };

    const storedInsight = await storage.upsertAdInsight(insight);

    // Store actions if present
    if (insightData.actions && Array.isArray(insightData.actions)) {
      for (const actionData of insightData.actions) {
        try {
          const action: InsertAdAction = {
            insightId: storedInsight.id,
            adId: insight.adId,
            actionType: actionData.action_type,
            value: actionData.value ? actionData.value.toString() : '0',
            count: Number(actionData.count || 0),
            attribution1dClick: Number(actionData['1d_click'] || 0),
            attribution7dClick: Number(actionData['7d_click'] || 0),
            attribution28dClick: Number(actionData['28d_click'] || 0),
            attribution1dView: Number(actionData['1d_view'] || 0),
            attribution7dView: Number(actionData['7d_view'] || 0),
            attribution28dView: Number(actionData['28d_view'] || 0),
          };

          await storage.upsertAdAction(action);
        } catch (error) {
          console.error(`Error storing action for insight ${storedInsight.id}:`, error);
        }
      }
    }
  }

  private calculateRoas(spend?: number, conversionValue?: number): string | null {
    if (!spend || !conversionValue || spend === 0) {
      return null;
    }
    return (conversionValue / spend).toFixed(4);
  }

  async getActiveSyncs(): Promise<SyncJob[]> {
    return await storage.getActiveSyncJobs();
  }

  async cancelSync(syncJobId: string): Promise<void> {
    await storage.updateSyncJob(syncJobId, {
      status: 'failed',
      completedAt: new Date(),
      errorMessage: 'Cancelled by user',
    });
  }
}

export const etlPipeline = new ETLPipeline();
