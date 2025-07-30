import { storage } from "../storage";
import { getValidAccessToken } from "./metaAuth";
import { mastraAgent } from "./mastraAgent";
import { metaGraphAPI } from "./metaGraphApi";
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
    syncType: 'campaigns' | 'insights' | 'creatives' | 'audiences' | 'lead_forms' | 'business_assets' | 'enhanced_insights' | 'full_sync' = 'full_sync',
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
        case 'audiences':
          recordsProcessed = await this.syncAudiences(adAccount.id, adAccount.accountId, accessToken);
          break;
        case 'lead_forms':
          recordsProcessed = await this.syncLeadForms(adAccount.id, adAccount.accountId, accessToken);
          break;
        case 'business_assets':
          recordsProcessed = await this.syncBusinessAssets(syncJob.userId, adAccount.businessAccountId, accessToken);
          break;
        case 'enhanced_insights':
          recordsProcessed = await this.syncEnhancedInsights(adAccount.id, adAccount.accountId, accessToken, options);
          break;
        case 'full_sync':
          const campaignCount = await this.syncCampaigns(adAccount.id, adAccount.accountId, accessToken);
          const creativeCount = await this.syncCreatives(adAccount.id, adAccount.accountId, accessToken);
          const audienceCount = await this.syncAudiences(adAccount.id, adAccount.accountId, accessToken);
          const leadFormCount = await this.syncLeadForms(adAccount.id, adAccount.accountId, accessToken);
          const businessAssetCount = await this.syncBusinessAssets(syncJob.userId, adAccount.businessAccountId, accessToken);
          const insightCount = await this.syncInsights(adAccount.id, adAccount.accountId, accessToken, options);
          const enhancedInsightCount = await this.syncEnhancedInsights(adAccount.id, adAccount.accountId, accessToken, options);
          recordsProcessed = campaignCount + creativeCount + audienceCount + leadFormCount + businessAssetCount + insightCount + enhancedInsightCount;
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

  /**
   * Sync Custom and Saved Audiences (NEW)
   */
  private async syncAudiences(adAccountId: string, metaAdAccountId: string, accessToken: string): Promise<number> {
    console.log(`Syncing audiences for ad account ${adAccountId}`);
    
    let processedCount = 0;

    try {
      // Sync Custom Audiences  
      const customAudiencesResponse = await metaGraphAPI.getCustomAudiences(accessToken, metaAdAccountId);
      
      if (customAudiencesResponse.data) {
        for (const audienceData of customAudiencesResponse.data) {
          try {
            await storage.upsertCustomAudience({
              id: audienceData.id,
              adAccountId,
              name: audienceData.name,
              description: audienceData.description,
              approximateCount: audienceData.approximate_count,
              audienceType: audienceData.audience_type,
              dataSource: audienceData.data_source,
              deliveryStatus: audienceData.delivery_status,
              operationStatus: audienceData.operation_status,
              permissionForActions: audienceData.permission_for_actions,
              pixelId: audienceData.pixel_id,
              retentionDays: audienceData.retention_days,
              rule: audienceData.rule,
              subtype: audienceData.subtype,
              metaCreatedTime: new Date(audienceData.created_time),
              metaUpdatedTime: new Date(audienceData.updated_time),
            });
            processedCount++;
          } catch (error) {
            console.error(`Error storing custom audience ${audienceData.id}:`, error);
          }
        }
      }

      // Sync Saved Audiences
      const savedAudiencesResponse = await metaGraphAPI.getSavedAudiences(accessToken, metaAdAccountId);
      
      if (savedAudiencesResponse.data) {
        for (const audienceData of savedAudiencesResponse.data) {
          try {
            await storage.upsertSavedAudience({
              id: audienceData.id,
              adAccountId,
              name: audienceData.name,
              targeting: audienceData.targeting,
              approximateCount: audienceData.approximate_count,
              permissionForActions: audienceData.permission_for_actions,
              metaCreatedTime: new Date(audienceData.created_time),
              metaUpdatedTime: new Date(audienceData.updated_time),
            });
            processedCount++;
          } catch (error) {
            console.error(`Error storing saved audience ${audienceData.id}:`, error);
          }
        }
      }

      console.log(`Synced ${processedCount} audiences for ad account ${adAccountId}`);
      return processedCount;

    } catch (error) {
      console.error(`Error syncing audiences for account ${adAccountId}:`, error);
      return processedCount;
    }
  }

  /**
   * Sync Lead Forms (NEW)
   */
  private async syncLeadForms(adAccountId: string, metaAdAccountId: string, accessToken: string): Promise<number> {
    console.log(`Syncing lead forms for ad account ${adAccountId}`);
    
    let processedCount = 0;

    try {
      // Get business pages first to access lead forms
      const adAccount = await storage.getMetaAdAccount(adAccountId);
      if (!adAccount) return 0;

      const businessAssets = await metaGraphAPI.getBusinessAssets(
        accessToken, 
        adAccount.businessAccountId, 
        'owned_pages'
      );

      if (businessAssets.data) {
        for (const page of businessAssets.data) {
          try {
            const leadFormsResponse = await metaGraphAPI.getLeadForms(accessToken, page.id);
            
            if (leadFormsResponse.data) {
              for (const formData of leadFormsResponse.data) {
                try {
                  await storage.upsertLeadForm({
                    id: formData.id,
                    pageId: page.id,
                    adAccountId,
                    name: formData.name,
                    questions: formData.questions,
                    privacyPolicyUrl: formData.privacy_policy_url,
                    followUpActionUrl: formData.follow_up_action_url,
                    status: formData.status,
                    leadsCount: formData.leads_count,
                    metaCreatedTime: new Date(formData.created_time),
                    metaUpdatedTime: new Date(formData.updated_time),
                  });
                  processedCount++;
                } catch (error) {
                  console.error(`Error storing lead form ${formData.id}:`, error);
                }
              }
            }
          } catch (error) {
            console.error(`Error fetching lead forms for page ${page.id}:`, error);
          }
        }
      }

      console.log(`Synced ${processedCount} lead forms for ad account ${adAccountId}`);
      return processedCount;

    } catch (error) {
      console.error(`Error syncing lead forms for account ${adAccountId}:`, error);
      return processedCount;
    }
  }

  /**
   * Sync Business Assets (NEW)
   */
  private async syncBusinessAssets(userId: string, businessAccountId: string, accessToken: string): Promise<number> {
    console.log(`Syncing business assets for business account ${businessAccountId}`);
    
    let processedCount = 0;

    try {
      const assetTypes = ['owned_pages', 'owned_pixels', 'owned_product_catalogs'] as const;

      for (const assetType of assetTypes) {
        try {
          const assetsResponse = await metaGraphAPI.getBusinessAssets(accessToken, businessAccountId, assetType);
          
          if (assetsResponse.data) {
            for (const assetData of assetsResponse.data) {
              try {
                await storage.upsertBusinessAsset({
                  id: `${assetType}_${assetData.id}`,
                  businessAccountId,
                  assetType: assetType.replace('owned_', ''),
                  assetId: assetData.id,
                  name: assetData.name,
                  category: assetData.category,
                  accessToken: assetData.access_token,
                  instagramBusinessAccount: assetData.instagram_business_account,
                  code: assetData.code,
                  lastFiredTime: assetData.last_fired_time ? new Date(assetData.last_fired_time) : null,
                  productCount: assetData.product_count,
                  vertical: assetData.vertical,
                  metadata: assetData,
                  metaCreatedTime: assetData.created_time ? new Date(assetData.created_time) : null,
                });
                processedCount++;
              } catch (error) {
                console.error(`Error storing business asset ${assetData.id}:`, error);
              }
            }
          }
        } catch (error) {
          console.error(`Error fetching ${assetType} for business ${businessAccountId}:`, error);
        }
      }

      console.log(`Synced ${processedCount} business assets for business account ${businessAccountId}`);
      return processedCount;

    } catch (error) {
      console.error(`Error syncing business assets for business ${businessAccountId}:`, error);
      return processedCount;
    }
  }

  /**
   * Sync Enhanced Insights with Breakdowns (NEW)
   */
  private async syncEnhancedInsights(adAccountId: string, metaAdAccountId: string, accessToken: string, options: SyncOptions): Promise<number> {
    console.log(`Syncing enhanced insights with breakdowns for ad account ${adAccountId}`);
    
    let processedCount = 0;

    try {
      // Get campaigns to fetch enhanced insights for
      const campaigns = await storage.getCampaignsByAdAccount(adAccountId);
      
      const dateStart = options.dateStart || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const dateEnd = options.dateEnd || new Date().toISOString().split('T')[0];
      
      const breakdowns = ['age', 'gender', 'country', 'placement'];

      for (const campaign of campaigns) {
        try {
          const enhancedInsightsResponse = await metaGraphAPI.getInsightsWithBreakdowns(
            accessToken,
            campaign.id,
            'campaign',
            { since: dateStart, until: dateEnd },
            breakdowns
          );

          if (enhancedInsightsResponse.data) {
            for (const insightData of enhancedInsightsResponse.data) {
              try {
                // Store main insight if not exists
                await this.storeInsight(adAccountId, insightData);

                // Store breakdown data for each breakdown type
                for (const breakdownType of breakdowns) {
                  if (insightData[breakdownType]) {
                    await storage.upsertInsightBreakdown({
                      insightId: `${insightData.campaign_id || insightData.adset_id || insightData.ad_id}_${insightData.date_start}`,
                      breakdownType,
                      breakdownValue: insightData[breakdownType],
                      impressions: parseInt(insightData.impressions) || 0,
                      clicks: parseInt(insightData.clicks) || 0,
                      spend: parseFloat(insightData.spend) || 0,
                      reach: parseInt(insightData.reach) || 0,
                      frequency: parseFloat(insightData.frequency) || 0,
                      cpc: parseFloat(insightData.cpc) || 0,
                      cpm: parseFloat(insightData.cpm) || 0,
                      ctr: parseFloat(insightData.ctr) || 0,
                      conversions: parseFloat(insightData.conversions) || 0,
                      publisherPlatform: insightData.publisher_platform,
                      platformPosition: insightData.platform_position,
                      impressionDevice: insightData.impression_device,
                    });
                    processedCount++;
                  }
                }
              } catch (error) {
                console.error(`Error storing enhanced insight for campaign ${campaign.id}:`, error);
              }
            }
          }
        } catch (error) {
          console.error(`Error fetching enhanced insights for campaign ${campaign.id}:`, error);
        }
      }

      console.log(`Synced ${processedCount} enhanced insight breakdowns for ad account ${adAccountId}`);
      return processedCount;

    } catch (error) {
      console.error(`Error syncing enhanced insights for account ${adAccountId}:`, error);
      return processedCount;
    }
  }

  private async syncCampaigns(adAccountId: string, metaAdAccountId: string, accessToken: string): Promise<number> {
    console.log(`Syncing campaigns for ad account ${adAccountId}`);
    
    try {
      // Use Meta Graph API service based on meta-ads-mcp patterns
      const response = await metaGraphAPI.getCampaigns(accessToken, metaAdAccountId, 500);
      const campaigns = response.data || [];
      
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
      // Use Meta Graph API service based on meta-ads-mcp patterns
      const response = await metaGraphAPI.getAdSets(accessToken, campaignId, 100);
      const adSets = response.data || [];
      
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
      // Use Meta Graph API service based on meta-ads-mcp patterns
      const response = await metaGraphAPI.getAds(accessToken, adSetId, 100);
      const ads = response.data || [];
      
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
      // Use Meta Graph API service based on meta-ads-mcp patterns
      const response = await metaGraphAPI.getAdCreatives(accessToken, metaAdAccountId, 500);
      const creatives = response.data || [];
      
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
        // Get insights for all campaigns using Meta Graph API service
        const campaignInsights = [];
        for (const campaignId of campaignIds) {
          try {
            const response = await metaGraphAPI.getInsights(
              accessToken,
              campaignId,
              'campaign',
              { since: dateStart, until: dateEnd },
              undefined,
              100
            );
            if (response.data) {
              campaignInsights.push(...response.data);
            }
          } catch (error) {
            console.error(`Error fetching insights for campaign ${campaignId}:`, error);
          }
        }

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
            // Get insights for ad batch using Meta Graph API service
            const adInsights = [];
            for (const adId of batch) {
              try {
                const response = await metaGraphAPI.getInsights(
                  accessToken,
                  adId,
                  'ad',
                  { since: dateStart, until: dateEnd },
                  undefined,
                  100
                );
                if (response.data) {
                  adInsights.push(...response.data);
                }
              } catch (error) {
                console.error(`Error fetching insights for ad ${adId}:`, error);
              }
            }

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
