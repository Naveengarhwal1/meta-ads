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
    syncType: 'campaigns' | 'insights' | 'creatives' | 'audiences' | 'lead_forms' | 'business_assets' | 'enhanced_insights' | 'pixel_events' | 'pixel_stats' | 'custom_conversions' | 'full_sync' = 'full_sync',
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
        case 'pixel_events':
          recordsProcessed = await this.syncPixelEvents(adAccount.id, adAccount.accountId, accessToken);
          break;
        case 'pixel_stats':
          recordsProcessed = await this.syncPixelStats(adAccount.id, adAccount.accountId, accessToken, options);
          break;
        case 'custom_conversions':
          recordsProcessed = await this.syncCustomConversions(adAccount.id, adAccount.accountId, accessToken);
          break;
        case 'full_sync':
          const campaignCount = await this.syncCampaigns(adAccount.id, adAccount.accountId, accessToken);
          const creativeCount = await this.syncCreatives(adAccount.id, adAccount.accountId, accessToken);
          const audienceCount = await this.syncAudiences(adAccount.id, adAccount.accountId, accessToken);
          const leadFormCount = await this.syncLeadForms(adAccount.id, adAccount.accountId, accessToken);
          const businessAssetCount = await this.syncBusinessAssets(syncJob.userId, adAccount.businessAccountId, accessToken);
          const insightCount = await this.syncInsights(adAccount.id, adAccount.accountId, accessToken, options);
          const enhancedInsightCount = await this.syncEnhancedInsights(adAccount.id, adAccount.accountId, accessToken, options);
          const pixelStatsCount = await this.syncPixelStats(adAccount.id, adAccount.accountId, accessToken, options);
          const customConversionsCount = await this.syncCustomConversions(adAccount.id, adAccount.accountId, accessToken);
          recordsProcessed = campaignCount + creativeCount + audienceCount + leadFormCount + businessAssetCount + insightCount + enhancedInsightCount + pixelStatsCount + customConversionsCount;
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
            const data = audienceData as any; // Type cast for Meta API response
            await storage.upsertCustomAudience({
              id: data.id,
              adAccountId,
              name: data.name,
              description: data.description,
              approximateCount: null, // Field not available in current API version
              audienceType: data.audience_type,
              dataSource: data.data_source,
              deliveryStatus: data.delivery_status,
              operationStatus: data.operation_status,
              permissionForActions: data.permission_for_actions,
              pixelId: data.pixel_id,
              retentionDays: data.retention_days,
              rule: data.rule,
              subtype: data.subtype,
              metaCreatedTime: data.created_time ? new Date(data.created_time) : new Date(),
              metaUpdatedTime: data.updated_time ? new Date(data.updated_time) : new Date(),
            });
            processedCount++;
          } catch (error) {
            console.error(`Error storing custom audience ${(audienceData as any).id}:`, error);
          }
        }
      }

      // Sync Saved Audiences
      const savedAudiencesResponse = await metaGraphAPI.getSavedAudiences(accessToken, metaAdAccountId);
      
      if (savedAudiencesResponse.data) {
        for (const audienceData of savedAudiencesResponse.data) {
          try {
            const data = audienceData as any; // Type cast for Meta API response
            await storage.upsertSavedAudience({
              id: data.id,
              adAccountId,
              name: data.name,
              targeting: data.targeting,
              approximateCount: data.approximate_count,
              permissionForActions: data.permission_for_actions,
              metaCreatedTime: data.created_time ? new Date(data.created_time) : new Date(),
              metaUpdatedTime: data.updated_time ? new Date(data.updated_time) : new Date(),
            });
            processedCount++;
          } catch (error) {
            console.error(`Error storing saved audience ${(audienceData as any).id}:`, error);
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
            const leadFormsResponse = await metaGraphAPI.getLeadForms(accessToken, (page as any).id);
            
            if (leadFormsResponse.data) {
              for (const formData of leadFormsResponse.data) {
                try {
                  const data = formData as any; // Type cast for Meta API response
                  const pageData = page as any; // Type cast for page data
                  await storage.upsertLeadForm({
                    id: data.id,
                    pageId: pageData.id,
                    adAccountId,
                    name: data.name,
                    questions: data.questions,
                    privacyPolicyUrl: data.privacy_policy_url,
                    followUpActionUrl: data.follow_up_action_url,
                    status: data.status,
                    leadsCount: data.leads_count,
                    metaCreatedTime: data.created_time ? new Date(data.created_time) : new Date(),
                    metaUpdatedTime: data.updated_time ? new Date(data.updated_time) : new Date(),
                  });
                  processedCount++;
                } catch (error) {
                  console.error(`Error storing lead form ${(formData as any).id}:`, error);
                }
              }
            }
          } catch (error) {
            console.error(`Error fetching lead forms for page ${(page as any).id}:`, error);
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
          
          if (assetsResponse.data && assetsResponse.data.length > 0) {
            for (const assetData of assetsResponse.data) {
              try {
                const data = assetData as any; // Type cast for Meta API response
                await storage.upsertBusinessAsset({
                  id: `${assetType}_${data.id}`,
                  businessAccountId,
                  assetType: assetType.replace('owned_', ''),
                  assetId: data.id,
                  name: data.name,
                  category: data.category,
                  accessToken: data.access_token,
                  instagramBusinessAccount: data.instagram_business_account,
                  code: data.code,
                  lastFiredTime: data.last_fired_time ? new Date(data.last_fired_time) : null,
                  productCount: data.product_count,
                  vertical: data.vertical,
                  metadata: data,
                  metaCreatedTime: data.created_time ? new Date(data.created_time) : null,
                });
                processedCount++;
              } catch (error) {
                console.error(`Error storing business asset ${(assetData as any).id}:`, error);
              }
            }
          }
        } catch (error) {
          console.error(`Error fetching ${assetType} for business ${businessAccountId}:`, error);
          // Continue with other asset types - permissions may vary by asset type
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
      
      const breakdowns = ['age', 'gender', 'country']; // Removed 'placement' - not valid for insights breakdowns

      for (const campaign of campaigns) {
        try {
          const enhancedInsightsResponse = await metaGraphAPI.getInsights(
            accessToken,
            campaign.id,
            'campaign',
            { since: dateStart, until: dateEnd },
            'age,gender,country'  // Only use valid breakdown fields
          );

          if (enhancedInsightsResponse.data) {
            for (const insightData of enhancedInsightsResponse.data) {
              try {
                const data = insightData as any; // Type cast for Meta API response
                // Store main insight if not exists
                await this.storeInsight(adAccountId, data);

                // Store breakdown data for each breakdown type
                for (const breakdownType of breakdowns) {
                  if (data[breakdownType]) {
                    await storage.upsertInsightBreakdown({
                      insightId: `${data.campaign_id || data.adset_id || data.ad_id}_${data.date_start}`,
                      breakdownType,
                      breakdownValue: data[breakdownType],
                      impressions: data.impressions?.toString() || '0',
                      clicks: data.clicks?.toString() || '0',
                      spend: data.spend?.toString() || '0',
                      reach: data.reach?.toString() || '0',
                      frequency: data.frequency?.toString() || '0',
                      cpc: data.cpc?.toString() || '0',
                      cpm: data.cpm?.toString() || '0',
                      ctr: data.ctr?.toString() || '0',
                      conversions: data.conversions?.toString() || '0',
                      publisherPlatform: null, // Not available in current API version
                      platformPosition: null, // Not available in current API version  
                      impressionDevice: null, // Not available in current API version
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
          const data = campaignData as any; // Type cast for Meta API response
          // Upsert campaign
          const campaign: InsertCampaign = {
            id: data.id,
            adAccountId,
            name: data.name,
            status: data.status,
            objective: data.objective,
            buyingType: data.buying_type,
            dailyBudget: data.daily_budget ? data.daily_budget.toString() : null,
            lifetimeBudget: data.lifetime_budget ? data.lifetime_budget.toString() : null,
            startTime: data.start_time ? new Date(data.start_time) : null,
            stopTime: data.stop_time ? new Date(data.stop_time) : null,
            createdTime: data.created_time ? new Date(data.created_time) : new Date(),
            updatedTime: data.updated_time ? new Date(data.updated_time) : new Date(),
          };

          await storage.upsertCampaign(campaign);
          
          // Sync ad sets for this campaign
          await this.syncAdSets(data.id, accessToken);
          
          processedCount++;
        } catch (error) {
          console.error(`Error syncing campaign ${(campaignData as any).id}:`, error);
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
          const data = adSetData as any; // Type cast for Meta API response
          const adSet: InsertAdSet = {
            id: data.id,
            campaignId,
            name: data.name,
            status: data.status,
            bidStrategy: data.bid_strategy,
            dailyBudget: data.daily_budget ? data.daily_budget.toString() : null,
            lifetimeBudget: data.lifetime_budget ? data.lifetime_budget.toString() : null,
            startTime: data.start_time ? new Date(data.start_time) : null,
            endTime: data.end_time ? new Date(data.end_time) : null,
            targeting: data.targeting,
            bidAmount: data.bid_amount ? data.bid_amount.toString() : null,
            createdTime: data.created_time ? new Date(data.created_time) : new Date(),
            updatedTime: data.updated_time ? new Date(data.updated_time) : new Date(),
          };

          await storage.upsertAdSet(adSet);
          
          // Sync ads for this ad set
          await this.syncAds(data.id, accessToken);
          
        } catch (error) {
          console.error(`Error syncing ad set ${(adSetData as any).id}:`, error);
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
          const data = adData as any; // Type cast for Meta API response
          const ad: InsertAd = {
            id: data.id,
            adSetId,
            name: data.name,
            status: data.status,
            creativeId: data.creative?.id,
            bidInfo: data.bid_info,
            targeting: data.targeting,
            createdTime: data.created_time ? new Date(data.created_time) : new Date(),
            updatedTime: data.updated_time ? new Date(data.updated_time) : new Date(),
          };

          await storage.upsertAd(ad);
          
        } catch (error) {
          console.error(`Error syncing ad ${(adData as any).id}:`, error);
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
          const data = creativeData as any; // Type cast for Meta API response
          const creative: InsertCreative = {
            id: data.id,
            adAccountId,
            name: data.name,
            title: data.title,
            body: data.body,
            imageUrl: data.image_url,
            videoUrl: data.video_url,
            callToActionType: data.call_to_action_type,
            linkUrl: data.link_url,
            objectStorySpec: data.object_story_spec,
            createdTime: data.created_time ? new Date(data.created_time) : new Date(),
            updatedTime: data.updated_time ? new Date(data.updated_time) : new Date(),
          };

          await storage.upsertCreative(creative);
          processedCount++;
          
        } catch (error) {
          console.error(`Error syncing creative ${(creativeData as any).id}:`, error);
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
            const data = insightData as any; // Type cast for Meta API response
            await this.storeInsight(adAccountId, data);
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
                const data = insightData as any; // Type cast for Meta API response
                await this.storeInsight(adAccountId, data);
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

  /**
   * Sync Pixel Events - Individual pixel events tracking (NEW)
   */  
  private async syncPixelEvents(adAccountId: string, metaAdAccountId: string, accessToken: string): Promise<number> {
    console.log(`Syncing pixel events for ad account ${adAccountId}`);
    
    let processedCount = 0;

    try {
      // Get pixels from business assets first
      const businessAccount = await storage.getBusinessAccountByAdAccount(adAccountId);
      if (!businessAccount) {
        console.warn(`No business account found for ad account ${adAccountId}`);
        return 0;
      }

      const pixelsResponse = await metaGraphAPI.getBusinessAssets(accessToken, businessAccount.businessId, 'owned_pixels');
      
      if (pixelsResponse.data) {
        for (const pixel of pixelsResponse.data) {
          try {
            // Get pixel events stats for each pixel
            const dateRange = {
              since: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Last 30 days
              until: new Date().toISOString().split('T')[0]
            };

            const eventStatsResponse = await metaGraphAPI.getPixelEventStats(
              accessToken, 
              pixel.id, 
              dateRange,
              ['PageView', 'ViewContent', 'AddToCart', 'Purchase', 'Lead', 'CompleteRegistration']
            );

            if (eventStatsResponse.data) {
              for (const eventStat of eventStatsResponse.data) {
                try {
                  const data = eventStat as any;
                  
                  // Store individual pixel event aggregates
                  await storage.upsertPixelEvent({
                    pixelId: (pixel as any).id,
                    adAccountId,
                    eventName: data.event_name || 'Unknown',
                    eventTime: new Date(),
                    actionSource: 'website',
                    metadata: { source: 'api_stats', aggregated: true, count: data.count || 0 }
                  });
                  processedCount++;
                } catch (error) {
                  console.error(`Error storing pixel event for pixel ${(pixel as any).id}:`, error);
                }
              }
            }
          } catch (error) {
            console.error(`Error syncing events for pixel ${(pixel as any).id}:`, error);
          }
        }
      }
    } catch (error) {
      console.error("Error syncing pixel events:", error);
      throw error;
    }

    console.log(`Synced ${processedCount} pixel events for ad account ${adAccountId}`);
    return processedCount;
  }

  /**
   * Sync Pixel Stats - Aggregated pixel performance data (NEW)
   */
  private async syncPixelStats(adAccountId: string, metaAdAccountId: string, accessToken: string, options: SyncOptions = {}): Promise<number> {
    console.log(`Syncing pixel stats for ad account ${adAccountId}`);
    
    let processedCount = 0;

    try {
      // Get pixels from business assets
      const businessAccount = await storage.getBusinessAccountByAdAccount(adAccountId);
      if (!businessAccount) {
        console.warn(`No business account found for ad account ${adAccountId}`);
        return 0;
      }

      try {
        const pixelsResponse = await metaGraphAPI.getBusinessAssets(accessToken, businessAccount.businessId, 'owned_pixels');
        
        if (pixelsResponse.data) {
          for (const pixel of pixelsResponse.data) {
            try {
              // Get comprehensive pixel stats
              const statsResponse = await metaGraphAPI.getPixelStats(accessToken, (pixel as any).id, 'event_total_counts');

              if (statsResponse.data) {
                const eventCounts: any = {};
                let totalEvents = 0;

                // Process event counts
                for (const statEntry of statsResponse.data) {
                  const eventName = (statEntry as any).event_name;
                  const count = (statEntry as any).count || 0;
                  eventCounts[eventName] = count;
                  totalEvents += count;
                }

                // Create aggregated pixel stats record
                const dateStart = new Date(Date.now() - 24 * 60 * 60 * 1000); // Yesterday
                const dateEnd = new Date(); // Today

                await storage.upsertPixelStats({
                  pixelId: (pixel as any).id,
                  adAccountId,
                  dateStart,
                  dateEnd,
                  totalEvents,
                  pageViews: eventCounts['PageView'] || 0,
                  viewContent: eventCounts['ViewContent'] || 0,
                  addToCart: eventCounts['AddToCart'] || 0,
                  purchases: eventCounts['Purchase'] || 0,
                  leads: eventCounts['Lead'] || 0,
                  completeRegistrations: eventCounts['CompleteRegistration'] || 0,
                  initiateCheckout: eventCounts['InitiateCheckout'] || 0,
                  addToWishlist: eventCounts['AddToWishlist'] || 0,
                  searches: eventCounts['Search'] || 0,
                  customEvents: eventCounts['CustomEvent'] || 0,
                  averageMatchQuality: "0.85", // Default for API-based data
                  highQualityEvents: Math.floor(totalEvents * 0.85),
                  lowQualityEvents: Math.floor(totalEvents * 0.15),
                });
                processedCount++;
              }
            } catch (error) {
              console.error(`Error syncing stats for pixel ${(pixel as any).id}:`, error);
            }
          }
        }
      } catch (error) {
        console.error(`Error accessing business assets for pixel stats: ${(error as any).message}`);
        // Continue without pixel stats if business permissions are missing
        return 0;
      }
    } catch (error) {
      console.error("Error syncing pixel stats:", error);
      // Don't throw error - allow other sync operations to continue
      return 0;
    }

    console.log(`Synced ${processedCount} pixel stats for ad account ${adAccountId}`);
    return processedCount;
  }

  /**
   * Sync Custom Conversions - Meta's custom conversion rules (NEW)
   */
  private async syncCustomConversions(adAccountId: string, metaAdAccountId: string, accessToken: string): Promise<number> {
    console.log(`Syncing custom conversions for ad account ${adAccountId}`);
    
    let processedCount = 0;

    try {
      const conversionsResponse = await metaGraphAPI.getCustomConversions(accessToken, metaAdAccountId);
      
      if (conversionsResponse.data) {
        for (const conversionData of conversionsResponse.data) {
          try {
            const data = conversionData as any;
            
            await storage.upsertCustomConversion({
              id: data.id,
              adAccountId,
              pixelId: data.pixel_id,
              name: data.name,
              description: data.description,
              eventType: data.event_type,
              rule: data.rule,
              defaultConversionValue: data.default_conversion_value ? data.default_conversion_value.toString() : null,
              conversionValueCurrency: data.conversion_value_currency,
              isActive: !data.is_archived,
              creationTime: data.creation_time ? new Date(data.creation_time) : new Date(),
            });
            processedCount++;
          } catch (error) {
            console.error(`Error storing custom conversion ${(conversionData as any).id}:`, error);
          }
        }
      }
    } catch (error) {
      console.error(`Error syncing custom conversions: ${(error as any).message}`);
      // Don't throw error - allow other sync operations to continue
      return 0;
    }

    console.log(`Synced ${processedCount} custom conversions for ad account ${adAccountId}`);
    return processedCount;
  }
}

export const etlPipeline = new ETLPipeline();
