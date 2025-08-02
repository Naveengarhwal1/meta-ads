import {
  users,
  metaBusinessAccounts,
  metaAdAccounts,
  campaigns,
  adSets,
  ads,
  creatives,
  adInsights,
  adActions,
  aiInsights,
  syncJobs,
  customAudiences,
  savedAudiences,
  leadForms,
  businessAssets,
  insightBreakdowns,
  pixelEvents,
  pixelStats,
  customConversions,
  type User,
  type UpsertUser,
  type MetaBusinessAccount,
  type InsertMetaBusinessAccount,
  type MetaAdAccount,
  type InsertMetaAdAccount,
  type Campaign,
  type InsertCampaign,
  type AdSet,
  type InsertAdSet,
  type Ad,
  type InsertAd,
  type Creative,
  type InsertCreative,
  type AdInsight,
  type InsertAdInsight,
  type AdAction,
  type InsertAdAction,
  type AiInsight,
  type InsertAiInsight,
  type SyncJob,
  type InsertSyncJob,
  type CustomAudience,
  type InsertCustomAudience,
  type SavedAudience,
  type InsertSavedAudience,
  type LeadForm,
  type InsertLeadForm,
  type BusinessAsset,
  type InsertBusinessAsset,
  type InsightBreakdown,
  type InsertInsightBreakdown,
  type PixelEvent,
  type InsertPixelEvent,
  type PixelStats,
  type InsertPixelStats,
  type CustomConversion,
  type InsertCustomConversion,
  type AccountSettings,
  type InsertAccountSettings,
  type CustomMetric,
  type InsertCustomMetric,
  accountSettings,
  customMetrics,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, inArray, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Meta Business Account operations
  createMetaBusinessAccount(account: InsertMetaBusinessAccount): Promise<MetaBusinessAccount>;
  upsertMetaBusinessAccount(account: InsertMetaBusinessAccount): Promise<MetaBusinessAccount>;
  getMetaBusinessAccountsByUser(userId: string): Promise<MetaBusinessAccount[]>;
  updateMetaBusinessAccount(id: string, updates: Partial<InsertMetaBusinessAccount>): Promise<MetaBusinessAccount | undefined>;
  getMetaBusinessAccount(id: string): Promise<MetaBusinessAccount | undefined>;

  // Meta Ad Account operations
  createMetaAdAccount(account: InsertMetaAdAccount): Promise<MetaAdAccount>;
  upsertMetaAdAccount(account: InsertMetaAdAccount): Promise<MetaAdAccount>;
  getMetaAdAccountsByBusiness(businessAccountId: string): Promise<MetaAdAccount[]>;
  getMetaAdAccountsByUser(userId: string): Promise<MetaAdAccount[]>;
  updateMetaAdAccount(id: string, updates: Partial<InsertMetaAdAccount>): Promise<MetaAdAccount | undefined>;
  getMetaAdAccount(id: string): Promise<MetaAdAccount | undefined>;
  
  // User ad account selection
  updateUserSelectedAdAccount(userId: string, adAccountId: string | null): Promise<void>;
  getUserSelectedAdAccount(userId: string): Promise<MetaAdAccount | undefined>;
  deleteMetaAdAccount(id: string): Promise<void>;

  // Campaign operations
  upsertCampaign(campaign: InsertCampaign): Promise<Campaign>;
  getCampaignsByAdAccount(adAccountId: string): Promise<Campaign[]>;
  getCampaign(id: string): Promise<Campaign | undefined>;
  updateCampaignSyncTime(id: string): Promise<void>;

  // Ad Set operations
  upsertAdSet(adSet: InsertAdSet): Promise<AdSet>;
  getAdSetsByCampaign(campaignId: string): Promise<AdSet[]>;
  getAdSetsByAdAccount(adAccountId: string): Promise<AdSet[]>;
  getAdSet(id: string): Promise<AdSet | undefined>;
  updateAdSetSyncTime(id: string): Promise<void>;

  // Ad operations
  upsertAd(ad: InsertAd): Promise<Ad>;
  getAdsByAdSet(adSetId: string): Promise<Ad[]>;
  getAdsByAdAccount(adAccountId: string): Promise<Ad[]>;
  getAdsByCreative(creativeId: string): Promise<string[]>;
  getAd(id: string): Promise<Ad | undefined>;
  getAdById(id: string): Promise<Ad | undefined>;
  updateAdSyncTime(id: string): Promise<void>;

  // Creative operations
  upsertCreative(creative: InsertCreative): Promise<Creative>;
  getCreativesByAdAccount(adAccountId: string): Promise<Creative[]>;
  getCreative(id: string): Promise<Creative | undefined>;
  updateCreativeSyncTime(id: string): Promise<void>;

  // Ad Insights operations
  upsertAdInsight(insight: InsertAdInsight): Promise<AdInsight>;
  getInsightsByAdAccount(adAccountId: string, startDate?: Date, endDate?: Date): Promise<AdInsight[]>;
  getInsightsByCampaign(campaignId: string, startDate?: Date, endDate?: Date): Promise<AdInsight[]>;
  getInsightsByAd(adId: string, startDate?: Date, endDate?: Date): Promise<AdInsight[]>;

  // Ad Actions operations
  upsertAdAction(action: InsertAdAction): Promise<AdAction>;
  getActionsByInsight(insightId: string): Promise<AdAction[]>;

  // AI Insights operations
  createAiInsight(insight: InsertAiInsight): Promise<AiInsight>;
  getAiInsightsByUser(userId: string, limit?: number): Promise<AiInsight[]>;
  getAiInsightsByAdAccount(adAccountId: string, limit?: number): Promise<AiInsight[]>;
  getAiInsightsByCreative(creativeId: string): Promise<AiInsight[]>;
  updateAiInsightBookmark(id: string, isBookmarked: boolean): Promise<void>;
  archiveAiInsight(id: string): Promise<void>;

  // Sync Jobs operations
  createSyncJob(job: InsertSyncJob): Promise<SyncJob>;
  updateSyncJob(id: string, updates: Partial<InsertSyncJob>): Promise<SyncJob | undefined>;
  getSyncJobsByUser(userId: string, limit?: number): Promise<SyncJob[]>;
  getSyncJobsByAdAccount(adAccountId: string, limit?: number): Promise<SyncJob[]>;
  getActiveSyncJobs(): Promise<SyncJob[]>;

  // Analytics operations
  getAdAccountSummary(adAccountId: string, startDate?: Date, endDate?: Date): Promise<{
    totalSpend: number;
    totalImpressions: number;
    totalClicks: number;
    totalConversions: number;
    avgCtr: number;
    avgCpc: number;
    avgRoas: number;
  }>;
  getTopPerformingCreatives(adAccountId: string, limit?: number): Promise<{
    creative: Creative;
    totalSpend: number;
    totalConversions: number;
    avgCtr: number;
    avgRoas: number;
  }[]>;

  // Additional missing methods for complete coverage
  upsertCustomAudience(audience: InsertCustomAudience): Promise<CustomAudience>;
  upsertSavedAudience(audience: InsertSavedAudience): Promise<SavedAudience>;
  upsertLeadForm(form: InsertLeadForm): Promise<LeadForm>;
  upsertBusinessAsset(asset: InsertBusinessAsset): Promise<BusinessAsset>;
  
  // Pixel Events operations (NEW) - INSERT-only for individual events
  insertPixelEvent(data: InsertPixelEvent): Promise<PixelEvent>;
  getPixelEventsByPixel(pixelId: string): Promise<PixelEvent[]>;
  
  // Business account helper methods
  getBusinessAccountByAdAccount(adAccountId: string): Promise<MetaBusinessAccount | undefined>;

  // Account Settings operations
  upsertAccountSettings(settings: InsertAccountSettings): Promise<AccountSettings>;
  getAccountSettings(userId: string, adAccountId: string): Promise<AccountSettings | undefined>;
  updateAccountSettings(id: string, updates: Partial<InsertAccountSettings>): Promise<AccountSettings | undefined>;

  // Custom Metrics operations
  createCustomMetric(metric: InsertCustomMetric): Promise<CustomMetric>;
  getCustomMetricsByAdAccount(adAccountId: string): Promise<CustomMetric[]>;
  getCustomMetric(id: string): Promise<CustomMetric | undefined>;
  updateCustomMetric(id: string, updates: Partial<InsertCustomMetric>): Promise<CustomMetric | undefined>;
  deleteCustomMetric(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user!;
  }

  // Meta Business Account operations
  async createMetaBusinessAccount(account: InsertMetaBusinessAccount): Promise<MetaBusinessAccount> {
    const [created] = await db
      .insert(metaBusinessAccounts)
      .values([account])
      .onConflictDoUpdate({
        target: [metaBusinessAccounts.userId, metaBusinessAccounts.businessId],
        set: {
          ...account,
          updatedAt: new Date(),
        },
      })
      .returning();
    return created;
  }

  async upsertMetaBusinessAccount(account: InsertMetaBusinessAccount): Promise<MetaBusinessAccount> {
    const [upserted] = await db
      .insert(metaBusinessAccounts)
      .values([account])
      .onConflictDoUpdate({
        target: [metaBusinessAccounts.userId, metaBusinessAccounts.businessId],
        set: {
          businessName: account.businessName,
          accessToken: account.accessToken,
          refreshToken: account.refreshToken,
          tokenExpiresAt: account.tokenExpiresAt,
          isActive: account.isActive ?? true,
          updatedAt: new Date(),
        },
      })
      .returning();
    return upserted;
  }

  async getMetaBusinessAccountsByUser(userId: string): Promise<MetaBusinessAccount[]> {
    return await db
      .select()
      .from(metaBusinessAccounts)
      .where(and(eq(metaBusinessAccounts.userId, userId), eq(metaBusinessAccounts.isActive, true)));
  }

  async updateMetaBusinessAccount(id: string, updates: Partial<InsertMetaBusinessAccount>): Promise<MetaBusinessAccount | undefined> {
    const [updated] = await db
      .update(metaBusinessAccounts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(metaBusinessAccounts.id, id))
      .returning();
    return updated;
  }

  async getMetaBusinessAccount(id: string): Promise<MetaBusinessAccount | undefined> {
    const [account] = await db
      .select()
      .from(metaBusinessAccounts)
      .where(eq(metaBusinessAccounts.id, id));
    return account;
  }

  // Meta Ad Account operations
  async createMetaAdAccount(account: InsertMetaAdAccount): Promise<MetaAdAccount> {
    const [created] = await db
      .insert(metaAdAccounts)
      .values([account])
      .returning();
    return created;
  }

  async upsertMetaAdAccount(account: InsertMetaAdAccount): Promise<MetaAdAccount> {
    const [upserted] = await db
      .insert(metaAdAccounts)
      .values([account])
      .onConflictDoUpdate({
        target: [metaAdAccounts.businessAccountId, metaAdAccounts.accountId],
        set: {
          accountName: account.accountName,
          currency: account.currency,
          timezone: account.timezone,
          isActive: account.isActive ?? true,
          updatedAt: new Date(),
        },
      })
      .returning();
    return upserted;
  }

  async getMetaAdAccountsByBusiness(businessAccountId: string): Promise<MetaAdAccount[]> {
    return await db
      .select()
      .from(metaAdAccounts)
      .where(and(
        eq(metaAdAccounts.businessAccountId, businessAccountId),
        eq(metaAdAccounts.isActive, true)
      ));
  }

  async getMetaAdAccountsByUser(userId: string): Promise<any[]> {
    const accounts = await db
      .select({
        id: metaAdAccounts.id,
        businessAccountId: metaAdAccounts.businessAccountId,
        accountId: metaAdAccounts.accountId,
        accountName: metaAdAccounts.accountName,
        currency: metaAdAccounts.currency,
        timezone: metaAdAccounts.timezone,
        isActive: metaAdAccounts.isActive,
        lastSyncAt: metaAdAccounts.lastSyncAt,
        createdAt: metaAdAccounts.createdAt,
        updatedAt: metaAdAccounts.updatedAt,
      })
      .from(metaAdAccounts)
      .innerJoin(metaBusinessAccounts, eq(metaAdAccounts.businessAccountId, metaBusinessAccounts.id))
      .where(and(
        eq(metaBusinessAccounts.userId, userId),
        eq(metaAdAccounts.isActive, true)
      ));
    
    // Map accountName to name for frontend compatibility
    return accounts.map(account => ({
      ...account,
      name: account.accountName, // Add name field for frontend
      businessAccountId: account.businessAccountId
    }));
  }

  async updateMetaAdAccount(id: string, updates: Partial<InsertMetaAdAccount>): Promise<MetaAdAccount | undefined> {
    const [updated] = await db
      .update(metaAdAccounts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(metaAdAccounts.id, id))
      .returning();
    return updated;
  }

  async getMetaAdAccount(id: string): Promise<MetaAdAccount | undefined> {
    const [account] = await db
      .select()
      .from(metaAdAccounts)
      .where(eq(metaAdAccounts.id, id));
    return account;
  }

  // User ad account selection
  async updateUserSelectedAdAccount(userId: string, adAccountId: string | null): Promise<void> {
    await db
      .update(users)
      .set({ selectedAdAccountId: adAccountId, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async getUserSelectedAdAccount(userId: string): Promise<MetaAdAccount | undefined> {
    const [result] = await db
      .select({
        id: metaAdAccounts.id,
        businessAccountId: metaAdAccounts.businessAccountId,
        accountId: metaAdAccounts.accountId,
        accountName: metaAdAccounts.accountName,
        currency: metaAdAccounts.currency,
        timezone: metaAdAccounts.timezone,
        isActive: metaAdAccounts.isActive,
        lastSyncAt: metaAdAccounts.lastSyncAt,
        createdAt: metaAdAccounts.createdAt,
        updatedAt: metaAdAccounts.updatedAt,
      })
      .from(users)
      .innerJoin(metaAdAccounts, eq(users.selectedAdAccountId, metaAdAccounts.id))
      .where(eq(users.id, userId));
    return result;
  }

  async deleteMetaAdAccount(id: string): Promise<void> {
    await db
      .delete(metaAdAccounts)
      .where(eq(metaAdAccounts.id, id));
  }

  // Campaign operations
  async upsertCampaign(campaign: InsertCampaign): Promise<Campaign> {
    const [upserted] = await db
      .insert(campaigns)
      .values(campaign)
      .onConflictDoUpdate({
        target: campaigns.id,
        set: {
          ...campaign,
          lastSyncAt: new Date(),
        },
      })
      .returning();
    return upserted;
  }

  async getCampaignsByAdAccount(adAccountId: string): Promise<Campaign[]> {
    return await db
      .select()
      .from(campaigns)
      .where(and(eq(campaigns.adAccountId, adAccountId), eq(campaigns.isActive, true)))
      .orderBy(desc(campaigns.updatedTime));
  }

  async getCampaign(id: string): Promise<Campaign | undefined> {
    const [campaign] = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, id));
    return campaign;
  }

  async updateCampaignSyncTime(id: string): Promise<void> {
    await db
      .update(campaigns)
      .set({ lastSyncAt: new Date() })
      .where(eq(campaigns.id, id));
  }

  // Ad Set operations
  async upsertAdSet(adSet: InsertAdSet): Promise<AdSet> {
    const [upserted] = await db
      .insert(adSets)
      .values(adSet)
      .onConflictDoUpdate({
        target: adSets.id,
        set: {
          ...adSet,
          lastSyncAt: new Date(),
        },
      })
      .returning();
    return upserted;
  }

  async getAdSetsByCampaign(campaignId: string): Promise<AdSet[]> {
    return await db
      .select()
      .from(adSets)
      .where(and(eq(adSets.campaignId, campaignId), eq(adSets.isActive, true)))
      .orderBy(desc(adSets.updatedTime));
  }

  async getAdSetsByAdAccount(adAccountId: string): Promise<AdSet[]> {
    return await db
      .select({
        id: adSets.id,
        campaignId: adSets.campaignId,
        name: adSets.name,
        status: adSets.status,
        bidStrategy: adSets.bidStrategy,
        dailyBudget: adSets.dailyBudget,
        lifetimeBudget: adSets.lifetimeBudget,
        startTime: adSets.startTime,
        endTime: adSets.endTime,
        targeting: adSets.targeting,
        bidAmount: adSets.bidAmount,
        isActive: adSets.isActive,
        createdTime: adSets.createdTime,
        updatedTime: adSets.updatedTime,
        lastSyncAt: adSets.lastSyncAt,
      })
      .from(adSets)
      .innerJoin(campaigns, eq(adSets.campaignId, campaigns.id))
      .where(and(
        eq(campaigns.adAccountId, adAccountId),
        eq(adSets.isActive, true)
      ))
      .orderBy(desc(adSets.updatedTime));
  }

  async getAdSet(id: string): Promise<AdSet | undefined> {
    const [adSet] = await db
      .select()
      .from(adSets)
      .where(eq(adSets.id, id));
    return adSet;
  }

  async updateAdSetSyncTime(id: string): Promise<void> {
    await db
      .update(adSets)
      .set({ lastSyncAt: new Date() })
      .where(eq(adSets.id, id));
  }

  // Ad operations
  async upsertAd(ad: InsertAd): Promise<Ad> {
    const [upserted] = await db
      .insert(ads)
      .values(ad)
      .onConflictDoUpdate({
        target: ads.id,
        set: {
          ...ad,
          lastSyncAt: new Date(),
        },
      })
      .returning();
    return upserted;
  }

  async getAdsByAdSet(adSetId: string): Promise<Ad[]> {
    return await db
      .select()
      .from(ads)
      .where(and(eq(ads.adSetId, adSetId), eq(ads.isActive, true)))
      .orderBy(desc(ads.updatedTime));
  }

  async getAdsByAdAccount(adAccountId: string): Promise<Ad[]> {
    return await db
      .select({
        id: ads.id,
        adSetId: ads.adSetId,
        name: ads.name,
        status: ads.status,
        creativeId: ads.creativeId,
        bidInfo: ads.bidInfo,
        targeting: ads.targeting,
        isActive: ads.isActive,
        createdTime: ads.createdTime,
        updatedTime: ads.updatedTime,
        lastSyncAt: ads.lastSyncAt,
      })
      .from(ads)
      .innerJoin(adSets, eq(ads.adSetId, adSets.id))
      .innerJoin(campaigns, eq(adSets.campaignId, campaigns.id))
      .where(and(
        eq(campaigns.adAccountId, adAccountId),
        eq(ads.isActive, true)
      ))
      .orderBy(desc(ads.updatedTime));
  }

  async getAdsByCreative(creativeId: string): Promise<string[]> {
    const results = await db
      .select({ id: ads.id })
      .from(ads)
      .where(eq(ads.creativeId, creativeId));
    return results.map(ad => ad.id);
  }

  async getAdById(id: string): Promise<Ad | undefined> {
    const [ad] = await db
      .select()
      .from(ads)
      .where(eq(ads.id, id));
    return ad;
  }

  async getAd(id: string): Promise<Ad | undefined> {
    const [ad] = await db
      .select()
      .from(ads)
      .where(eq(ads.id, id));
    return ad;
  }

  async updateAdSyncTime(id: string): Promise<void> {
    await db
      .update(ads)
      .set({ lastSyncAt: new Date() })
      .where(eq(ads.id, id));
  }

  // Creative operations
  async upsertCreative(creative: InsertCreative): Promise<Creative> {
    const [upserted] = await db
      .insert(creatives)
      .values(creative)
      .onConflictDoUpdate({
        target: creatives.id,
        set: {
          ...creative,
          lastSyncAt: new Date(),
        },
      })
      .returning();
    return upserted;
  }

  async getCreativesByAdAccount(adAccountId: string): Promise<Creative[]> {
    return await db
      .select()
      .from(creatives)
      .where(and(eq(creatives.adAccountId, adAccountId), eq(creatives.isActive, true)))
      .orderBy(desc(creatives.updatedTime));
  }

  async getCreative(id: string): Promise<Creative | undefined> {
    const [creative] = await db
      .select()
      .from(creatives)
      .where(eq(creatives.id, id));
    return creative;
  }

  async updateCreativeSyncTime(id: string): Promise<void> {
    await db
      .update(creatives)
      .set({ lastSyncAt: new Date() })
      .where(eq(creatives.id, id));
  }

  // Ad Insights operations
  // Fixed: Use proper composite key upsert for insights (handles 28-day attribution windows)
  async upsertAdInsight(insight: InsertAdInsight): Promise<AdInsight> {
    const [upserted] = await db
      .insert(adInsights)
      .values(insight)
      .onConflictDoUpdate({
        target: [adInsights.adId, adInsights.dateStart, adInsights.dateStop],
        set: {
          // Update all metrics - insights can change due to attribution windows
          impressions: insight.impressions,
          clicks: insight.clicks,
          reach: insight.reach,
          frequency: insight.frequency,
          spend: insight.spend,
          cpc: insight.cpc,
          cpm: insight.cpm,
          ctr: insight.ctr,
          cpp: insight.cpp,
          conversions: insight.conversions,
          conversionValue: insight.conversionValue,
          costPerConversion: insight.costPerConversion,
          roas: insight.roas,
          uniqueClicks: insight.uniqueClicks,
          videoViews: insight.videoViews,
          video25PercentViews: insight.video25PercentViews,
          video50PercentViews: insight.video50PercentViews,
          video75PercentViews: insight.video75PercentViews,
          video100PercentViews: insight.video100PercentViews,
        },
      })
      .returning();
    return upserted;
  }



  async getInsightsByCampaign(campaignId: string, startDate?: Date, endDate?: Date): Promise<AdInsight[]> {
    const whereConditions = [eq(adInsights.campaignId, campaignId)];
    
    if (startDate) {
      whereConditions.push(gte(adInsights.dateStart, startDate));
    }
    if (endDate) {
      whereConditions.push(lte(adInsights.dateStop, endDate));
    }

    return await db
      .select()
      .from(adInsights)
      .where(and(...whereConditions))
      .orderBy(desc(adInsights.dateStart));
  }

  async getInsightsByAd(adId: string, startDate?: Date, endDate?: Date): Promise<AdInsight[]> {
    const whereConditions = [eq(adInsights.adId, adId)];
    
    if (startDate) {
      whereConditions.push(gte(adInsights.dateStart, startDate));
    }
    if (endDate) {
      whereConditions.push(lte(adInsights.dateStop, endDate));
    }

    return await db
      .select()
      .from(adInsights)
      .where(and(...whereConditions))
      .orderBy(desc(adInsights.dateStart));
  }

  // Ad Actions operations
  // Fixed: Use proper composite key upsert for actions (attribution updates)
  async upsertAdAction(action: InsertAdAction): Promise<AdAction> {
    const [upserted] = await db
      .insert(adActions)
      .values(action)
      .onConflictDoUpdate({
        target: [adActions.insightId, adActions.actionType],
        set: {
          // Update action metrics - can change due to attribution windows
          value: action.value,
          count: action.count,
          attribution1dClick: action.attribution1dClick,
          attribution7dClick: action.attribution7dClick,
          attribution28dClick: action.attribution28dClick,
          attribution1dView: action.attribution1dView,
          attribution7dView: action.attribution7dView,
          attribution28dView: action.attribution28dView,
        },
      })
      .returning();
    return upserted;
  }

  async getActionsByInsight(insightId: string): Promise<AdAction[]> {
    return await db
      .select()
      .from(adActions)
      .where(eq(adActions.insightId, insightId));
  }

  // AI Insights operations
  async createAiInsight(insight: InsertAiInsight): Promise<AiInsight> {
    const [created] = await db
      .insert(aiInsights)
      .values(insight)
      .returning();
    return created;
  }

  async getAiInsightsByUser(userId: string, limit = 50): Promise<AiInsight[]> {
    return await db
      .select()
      .from(aiInsights)
      .where(and(eq(aiInsights.userId, userId), eq(aiInsights.isArchived, false)))
      .orderBy(desc(aiInsights.createdAt))
      .limit(limit);
  }

  async getAiInsightsByAdAccount(adAccountId: string, limit = 50): Promise<AiInsight[]> {
    return await db
      .select()
      .from(aiInsights)
      .where(and(eq(aiInsights.adAccountId, adAccountId), eq(aiInsights.isArchived, false)))
      .orderBy(desc(aiInsights.createdAt))
      .limit(limit);
  }

  async getAiInsightsByCreative(creativeId: string): Promise<AiInsight[]> {
    return await db
      .select()
      .from(aiInsights)
      .where(and(
        eq(aiInsights.isArchived, false),
        sql`metadata->>'creativeId' = ${creativeId}`
      ))
      .orderBy(desc(aiInsights.createdAt));
  }

  async updateAiInsightBookmark(id: string, isBookmarked: boolean): Promise<void> {
    await db
      .update(aiInsights)
      .set({ isBookmarked })
      .where(eq(aiInsights.id, id));
  }

  async archiveAiInsight(id: string): Promise<void> {
    await db
      .update(aiInsights)
      .set({ isArchived: true })
      .where(eq(aiInsights.id, id));
  }

  // Sync Jobs operations
  async createSyncJob(job: InsertSyncJob): Promise<SyncJob> {
    const [created] = await db
      .insert(syncJobs)
      .values(job)
      .returning();
    return created;
  }

  async updateSyncJob(id: string, updates: Partial<InsertSyncJob>): Promise<SyncJob | undefined> {
    const [updated] = await db
      .update(syncJobs)
      .set(updates)
      .where(eq(syncJobs.id, id))
      .returning();
    return updated;
  }

  async getSyncJobsByUser(userId: string, limit = 20): Promise<SyncJob[]> {
    return await db
      .select()
      .from(syncJobs)
      .where(eq(syncJobs.userId, userId))
      .orderBy(desc(syncJobs.createdAt))
      .limit(limit);
  }

  async getSyncJobsByAdAccount(adAccountId: string, limit = 20): Promise<SyncJob[]> {
    return await db
      .select()
      .from(syncJobs)
      .where(eq(syncJobs.adAccountId, adAccountId))
      .orderBy(desc(syncJobs.createdAt))
      .limit(limit);
  }

  async getActiveSyncJobs(): Promise<SyncJob[]> {
    return await db
      .select()
      .from(syncJobs)
      .where(inArray(syncJobs.status, ['pending', 'running']))
      .orderBy(desc(syncJobs.createdAt));
  }

  // Analytics operations
  async getAdAccountSummary(adAccountId: string, startDate?: Date, endDate?: Date): Promise<{
    totalSpend: number;
    totalImpressions: number;
    totalClicks: number;
    totalConversions: number;
    avgCtr: number;
    avgCpc: number;
    avgRoas: number;
  }> {
    const whereConditions = [eq(adInsights.adAccountId, adAccountId)];
    
    if (startDate) {
      whereConditions.push(gte(adInsights.dateStart, startDate));
    }
    if (endDate) {
      whereConditions.push(lte(adInsights.dateStop, endDate));
    }

    const [summary] = await db
      .select({
        totalSpend: sql<number>`COALESCE(SUM(${adInsights.spend}), 0)`,
        totalImpressions: sql<number>`COALESCE(SUM(${adInsights.impressions}), 0)`,
        totalClicks: sql<number>`COALESCE(SUM(${adInsights.clicks}), 0)`,
        totalConversions: sql<number>`COALESCE(SUM(${adInsights.conversions}), 0)`,
        avgCtr: sql<number>`COALESCE(AVG(${adInsights.ctr}), 0)`,
        avgCpc: sql<number>`COALESCE(AVG(${adInsights.cpc}), 0)`,
        avgRoas: sql<number>`COALESCE(AVG(${adInsights.roas}), 0)`,
      })
      .from(adInsights)
      .where(and(...whereConditions));

    return summary;
  }

  async getTopPerformingCreatives(adAccountId: string, limit = 10): Promise<{
    creative: Creative;
    totalSpend: number;
    totalConversions: number;
    avgCtr: number;
    avgRoas: number;
  }[]> {
    return await db
      .select({
        creative: creatives,
        totalSpend: sql<number>`COALESCE(SUM(${adInsights.spend}), 0)`,
        totalConversions: sql<number>`COALESCE(SUM(${adInsights.conversions}), 0)`,
        avgCtr: sql<number>`COALESCE(AVG(${adInsights.ctr}), 0)`,
        avgRoas: sql<number>`COALESCE(AVG(${adInsights.roas}), 0)`,
      })
      .from(creatives)
      .innerJoin(ads, eq(creatives.id, ads.creativeId))
      .innerJoin(adInsights, eq(ads.id, adInsights.adId))
      .where(eq(creatives.adAccountId, adAccountId))
      .groupBy(creatives.id)
      .orderBy(desc(sql`SUM(${adInsights.conversions})`))
      .limit(limit);
  }

  // Custom Audiences operations (NEW)
  async upsertCustomAudience(data: InsertCustomAudience): Promise<CustomAudience> {
    const [audience] = await db
      .insert(customAudiences)
      .values(data)
      .onConflictDoUpdate({
        target: customAudiences.id,
        set: {
          ...data,
          createdAt: new Date(),
        },
      })
      .returning();
    return audience;
  }

  async getCustomAudiencesByAdAccount(adAccountId: string): Promise<CustomAudience[]> {
    return db.select().from(customAudiences).where(eq(customAudiences.adAccountId, adAccountId));
  }

  // Saved Audiences operations (NEW)
  async upsertSavedAudience(data: InsertSavedAudience): Promise<SavedAudience> {
    const [audience] = await db
      .insert(savedAudiences)
      .values(data)
      .onConflictDoUpdate({
        target: savedAudiences.id,
        set: {
          ...data,
          createdAt: new Date(),
        },
      })
      .returning();
    return audience;
  }

  async getSavedAudiencesByAdAccount(adAccountId: string): Promise<SavedAudience[]> {
    return db.select().from(savedAudiences).where(eq(savedAudiences.adAccountId, adAccountId));
  }

  // Lead Forms operations (NEW)
  async upsertLeadForm(data: InsertLeadForm): Promise<LeadForm> {
    const [form] = await db
      .insert(leadForms)
      .values(data)
      .onConflictDoUpdate({
        target: leadForms.id,
        set: {
          ...data,
          createdAt: new Date(),
        },
      })
      .returning();
    return form;
  }

  async getLeadFormsByAdAccount(adAccountId: string): Promise<LeadForm[]> {
    return db.select().from(leadForms).where(eq(leadForms.adAccountId, adAccountId));
  }

  // Business Assets operations (NEW)
  async upsertBusinessAsset(data: InsertBusinessAsset): Promise<BusinessAsset> {
    const [asset] = await db
      .insert(businessAssets)
      .values(data)
      .onConflictDoUpdate({
        target: businessAssets.id,
        set: {
          ...data,
          createdAt: new Date(),
        },
      })
      .returning();
    return asset;
  }

  async getBusinessAssetsByBusiness(businessAccountId: string): Promise<BusinessAsset[]> {
    return db.select().from(businessAssets).where(eq(businessAssets.businessAccountId, businessAccountId));
  }

  // Enhanced Insight Breakdowns operations (NEW)
  async upsertInsightBreakdown(data: InsertInsightBreakdown): Promise<InsightBreakdown> {
    const [breakdown] = await db
      .insert(insightBreakdowns)
      .values(data)
      .onConflictDoUpdate({
        target: [insightBreakdowns.insightId, insightBreakdowns.breakdownType, insightBreakdowns.breakdownValue],
        set: {
          ...data,
          createdAt: new Date(),
        },
      })
      .returning();
    return breakdown;
  }

  async getInsightBreakdownsByInsight(insightId: string): Promise<InsightBreakdown[]> {
    return db.select().from(insightBreakdowns).where(eq(insightBreakdowns.insightId, insightId));
  }

  // Pixel Events operations (NEW)
  // Fixed: Use INSERT-only for pixel events (individual events should never be updated)
  async insertPixelEvent(data: InsertPixelEvent): Promise<PixelEvent> {
    try {
      const [event] = await db
        .insert(pixelEvents)
        .values(data)
        .returning();
      return event;
    } catch (error) {
      // Handle duplicate eventId gracefully (deduplication)
      if (error instanceof Error && error.message.includes('duplicate')) {
        console.log(`Duplicate pixel event ${data.eventId} - skipping insert`);
        // Return existing event if possible
        const [existing] = await db
          .select()
          .from(pixelEvents)
          .where(eq(pixelEvents.eventId, data.eventId || ''))
          .limit(1);
        if (existing) return existing;
      }
      throw error;
    }
  }

  async getPixelEventsByPixel(pixelId: string): Promise<PixelEvent[]> {
    return db.select().from(pixelEvents).where(eq(pixelEvents.pixelId, pixelId));
  }

  // Pixel Stats operations (NEW)
  async upsertPixelStats(data: InsertPixelStats): Promise<PixelStats> {
    const [stats] = await db
      .insert(pixelStats)
      .values(data)
      .onConflictDoUpdate({
        target: pixelStats.id,
        set: {
          ...data,
          createdAt: new Date(),
        },
      })
      .returning();
    return stats;
  }

  async getPixelStatsByPixel(pixelId: string): Promise<PixelStats[]> {
    return db.select().from(pixelStats).where(eq(pixelStats.pixelId, pixelId));
  }

  // Custom Conversions operations (NEW)
  async upsertCustomConversion(data: InsertCustomConversion): Promise<CustomConversion> {
    const [conversion] = await db
      .insert(customConversions)
      .values(data)
      .onConflictDoUpdate({
        target: customConversions.id,
        set: {
          ...data,
          createdAt: new Date(),
        },
      })
      .returning();
    return conversion;
  }

  async getCustomConversionsByAdAccount(adAccountId: string): Promise<CustomConversion[]> {
    return db.select().from(customConversions).where(eq(customConversions.adAccountId, adAccountId));
  }

  // Helper method to get business account by ad account (NEW)
  async getBusinessAccountByAdAccount(adAccountId: string): Promise<MetaBusinessAccount | undefined> {
    const [adAccount] = await db
      .select()
      .from(metaAdAccounts)
      .where(eq(metaAdAccounts.id, adAccountId));
    
    if (!adAccount) return undefined;

    const [businessAccount] = await db
      .select()
      .from(metaBusinessAccounts)
      .where(eq(metaBusinessAccounts.id, adAccount.businessAccountId));
    
    return businessAccount;
  }

  // Get Meta Ad Account by ID (MISSING METHOD)
  async getMetaAdAccountById(adAccountId: string): Promise<MetaAdAccount | undefined> {
    const [account] = await db
      .select()
      .from(metaAdAccounts)
      .where(eq(metaAdAccounts.id, adAccountId));
    return account;
  }

  // Get Meta Business Account by ID (MISSING METHOD)
  async getMetaBusinessAccountById(businessAccountId: string): Promise<MetaBusinessAccount | undefined> {
    const [account] = await db
      .select()
      .from(metaBusinessAccounts)
      .where(eq(metaBusinessAccounts.id, businessAccountId));
    return account;
  }

  // Get insights by ad account (for metrics determination) - combined method
  async getInsightsByAdAccount(adAccountId: string, startDate?: Date, endDate?: Date, limit?: number): Promise<AdInsight[]> {
    const whereConditions = [eq(adInsights.adAccountId, adAccountId)];
    
    if (startDate) {
      whereConditions.push(gte(adInsights.dateStart, startDate));
    }
    if (endDate) {
      whereConditions.push(lte(adInsights.dateStop, endDate));
    }

    const query = db
      .select()
      .from(adInsights)
      .where(and(...whereConditions))
      .orderBy(desc(adInsights.dateStart));

    if (limit) {
      query.limit(limit);
    }

    return await query;
  }

  // Get available action types by ad account (for dynamic metrics)
  async getActionTypesByAdAccount(adAccountId: string): Promise<string[]> {
    const actions = await db
      .selectDistinct({ actionType: adActions.actionType })
      .from(adActions)
      .innerJoin(adInsights, eq(adActions.insightId, adInsights.id))
      .where(eq(adInsights.adAccountId, adAccountId));
    
    return actions.map(action => action.actionType);
  }

  // Get insights by date range (for export functionality)
  async getInsightsByDateRange(
    adAccountId: string, 
    startDate: Date, 
    endDate: Date,
    limit?: number
  ): Promise<AdInsight[]> {
    const query = db
      .select()
      .from(adInsights)
      .where(
        and(
          eq(adInsights.adAccountId, adAccountId),
          gte(adInsights.dateStart, startDate),
          lte(adInsights.dateStop, endDate)
        )
      )
      .orderBy(desc(adInsights.dateStart));

    if (limit) {
      query.limit(limit);
    }

    return await query;
  }

  // Account Settings operations
  async upsertAccountSettings(settings: InsertAccountSettings): Promise<AccountSettings> {
    const [upserted] = await db
      .insert(accountSettings)
      .values(settings)
      .onConflictDoUpdate({
        target: [accountSettings.adAccountId],
        set: {
          ...settings,
          updatedAt: new Date(),
        },
      })
      .returning();
    return upserted;
  }

  async getAccountSettings(adAccountId: string): Promise<AccountSettings | undefined> {
    const [settings] = await db
      .select()
      .from(accountSettings)
      .where(eq(accountSettings.adAccountId, adAccountId));
    return settings;
  }

  async updateAccountSettings(id: string, updates: Partial<InsertAccountSettings>): Promise<AccountSettings | undefined> {
    const [updated] = await db
      .update(accountSettings)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(accountSettings.id, id))
      .returning();
    return updated;
  }

  // Custom Metrics operations
  async createCustomMetric(metric: InsertCustomMetric): Promise<CustomMetric> {
    const [created] = await db
      .insert(customMetrics)
      .values(metric)
      .returning();
    return created;
  }

  async getCustomMetricsByAdAccount(adAccountId: string): Promise<CustomMetric[]> {
    return await db
      .select()
      .from(customMetrics)
      .where(eq(customMetrics.adAccountId, adAccountId))
      .orderBy(desc(customMetrics.createdAt));
  }

  async getCustomMetric(id: string): Promise<CustomMetric | undefined> {
    const [metric] = await db
      .select()
      .from(customMetrics)
      .where(eq(customMetrics.id, id));
    return metric;
  }

  async updateCustomMetric(id: string, updates: Partial<InsertCustomMetric>): Promise<CustomMetric | undefined> {
    const [updated] = await db
      .update(customMetrics)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(customMetrics.id, id))
      .returning();
    return updated;
  }

  async deleteCustomMetric(id: string): Promise<void> {
    await db
      .update(customMetrics)
      .set({
        updatedAt: new Date(),
      })
      .where(eq(customMetrics.id, id));
  }
}

export const storage = new DatabaseStorage();
