import { sql, relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  bigint,
  decimal,
  boolean,
  integer,
  unique,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Meta Business accounts connected by users
export const metaBusinessAccounts = pgTable("meta_business_accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  businessId: varchar("business_id").notNull(),
  businessName: varchar("business_name").notNull(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: timestamp("token_expires_at"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_meta_business_user_id").on(table.userId),
  unique("unique_user_business").on(table.userId, table.businessId),
]);

// Meta Ad accounts under business accounts
export const metaAdAccounts = pgTable("meta_ad_accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessAccountId: varchar("business_account_id").notNull().references(() => metaBusinessAccounts.id, { onDelete: 'cascade' }),
  accountId: varchar("account_id").notNull(),
  accountName: varchar("account_name").notNull(),
  currency: varchar("currency", { length: 3 }).notNull(),
  timezone: varchar("timezone").notNull(),
  isActive: boolean("is_active").default(true),
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_ad_accounts_business").on(table.businessAccountId),
  index("idx_ad_accounts_last_sync").on(table.lastSyncAt),
]);

// Campaigns table
export const campaigns = pgTable("campaigns", {
  id: varchar("id").primaryKey(),
  adAccountId: varchar("ad_account_id").notNull().references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  status: varchar("status").notNull(),
  objective: varchar("objective").notNull(),
  buyingType: varchar("buying_type"),
  dailyBudget: decimal("daily_budget", { precision: 12, scale: 2 }),
  lifetimeBudget: decimal("lifetime_budget", { precision: 12, scale: 2 }),
  startTime: timestamp("start_time"),
  stopTime: timestamp("stop_time"),
  isActive: boolean("is_active").default(true),
  createdTime: timestamp("created_time"),
  updatedTime: timestamp("updated_time"),
  lastSyncAt: timestamp("last_sync_at").defaultNow(),
}, (table) => [
  index("idx_campaigns_ad_account").on(table.adAccountId),
  index("idx_campaigns_status").on(table.status),
  index("idx_campaigns_objective").on(table.objective),
  index("idx_campaigns_last_sync").on(table.lastSyncAt),
]);

// Ad Sets table
export const adSets = pgTable("ad_sets", {
  id: varchar("id").primaryKey(),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  status: varchar("status").notNull(),
  bidStrategy: varchar("bid_strategy"),
  dailyBudget: decimal("daily_budget", { precision: 12, scale: 2 }),
  lifetimeBudget: decimal("lifetime_budget", { precision: 12, scale: 2 }),
  startTime: timestamp("start_time"),
  endTime: timestamp("end_time"),
  targeting: jsonb("targeting"),
  bidAmount: decimal("bid_amount", { precision: 12, scale: 4 }),
  isActive: boolean("is_active").default(true),
  createdTime: timestamp("created_time"),
  updatedTime: timestamp("updated_time"),
  lastSyncAt: timestamp("last_sync_at").defaultNow(),
}, (table) => [
  index("idx_adsets_campaign").on(table.campaignId),
  index("idx_adsets_status").on(table.status),
  index("idx_adsets_last_sync").on(table.lastSyncAt),
]);

// Ads table
export const ads = pgTable("ads", {
  id: varchar("id").primaryKey(),
  adSetId: varchar("ad_set_id").notNull().references(() => adSets.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  status: varchar("status").notNull(),
  creativeId: varchar("creative_id"),
  bidInfo: jsonb("bid_info"),
  targeting: jsonb("targeting"),
  isActive: boolean("is_active").default(true),
  createdTime: timestamp("created_time"),
  updatedTime: timestamp("updated_time"),
  lastSyncAt: timestamp("last_sync_at").defaultNow(),
}, (table) => [
  index("idx_ads_adset").on(table.adSetId),
  index("idx_ads_status").on(table.status),
  index("idx_ads_creative").on(table.creativeId),
  index("idx_ads_last_sync").on(table.lastSyncAt),
]);

// Creatives table
export const creatives = pgTable("creatives", {
  id: varchar("id").primaryKey(),
  adAccountId: varchar("ad_account_id").notNull().references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  name: varchar("name"),
  title: text("title"),
  body: text("body"),
  imageUrl: text("image_url"),
  videoUrl: text("video_url"),
  callToActionType: varchar("call_to_action_type"),
  linkUrl: text("link_url"),
  objectStorySpec: jsonb("object_story_spec"),
  isActive: boolean("is_active").default(true),
  createdTime: timestamp("created_time"),
  updatedTime: timestamp("updated_time"),
  lastSyncAt: timestamp("last_sync_at").defaultNow(),
}, (table) => [
  index("idx_creatives_ad_account").on(table.adAccountId),
  index("idx_creatives_last_sync").on(table.lastSyncAt),
]);

// Performance insights table (partitioned by date for better performance)
export const adInsights = pgTable("ad_insights", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  dateStart: timestamp("date_start").notNull(),
  dateStop: timestamp("date_stop").notNull(),
  adId: varchar("ad_id").references(() => ads.id, { onDelete: 'cascade' }),
  adSetId: varchar("ad_set_id").references(() => adSets.id, { onDelete: 'cascade' }),
  campaignId: varchar("campaign_id").references(() => campaigns.id, { onDelete: 'cascade' }),
  adAccountId: varchar("ad_account_id").notNull().references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  impressions: bigint("impressions", { mode: 'number' }).default(0),
  clicks: bigint("clicks", { mode: 'number' }).default(0),
  reach: bigint("reach", { mode: 'number' }).default(0),
  frequency: decimal("frequency", { precision: 10, scale: 4 }).default('0'),
  spend: decimal("spend", { precision: 12, scale: 2 }).default('0'),
  cpc: decimal("cpc", { precision: 10, scale: 4 }),
  cpm: decimal("cpm", { precision: 10, scale: 4 }),
  ctr: decimal("ctr", { precision: 8, scale: 6 }),
  cpp: decimal("cpp", { precision: 10, scale: 4 }),
  conversions: decimal("conversions", { precision: 10, scale: 4 }).default('0'),
  conversionValue: decimal("conversion_value", { precision: 12, scale: 2 }).default('0'),
  costPerConversion: decimal("cost_per_conversion", { precision: 10, scale: 4 }),
  roas: decimal("roas", { precision: 8, scale: 4 }),
  uniqueClicks: bigint("unique_clicks", { mode: 'number' }).default(0),
  videoViews: bigint("video_views", { mode: 'number' }).default(0),
  video25PercentViews: bigint("video_25_percent_views", { mode: 'number' }).default(0),
  video50PercentViews: bigint("video_50_percent_views", { mode: 'number' }).default(0),
  video75PercentViews: bigint("video_75_percent_views", { mode: 'number' }).default(0),
  video100PercentViews: bigint("video_100_percent_views", { mode: 'number' }).default(0),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_insights_date_start").on(table.dateStart),
  index("idx_insights_ad_account").on(table.adAccountId),
  index("idx_insights_campaign").on(table.campaignId),
  index("idx_insights_adset").on(table.adSetId),
  index("idx_insights_ad").on(table.adId),
  // Composite indexes for common query patterns
  index("idx_insights_account_date").on(table.adAccountId, table.dateStart),
  index("idx_insights_campaign_date").on(table.campaignId, table.dateStart),
  // Add unique constraint for proper upsert behavior (handles 28-day attribution windows)
  unique("unique_insight_ad_date").on(table.adId, table.dateStart, table.dateStop),
]);

// Action statistics table for conversion tracking
export const adActions = pgTable("ad_actions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  insightId: varchar("insight_id").notNull().references(() => adInsights.id, { onDelete: 'cascade' }),
  adId: varchar("ad_id").references(() => ads.id, { onDelete: 'cascade' }),
  actionType: varchar("action_type").notNull(),
  value: decimal("value", { precision: 12, scale: 2 }).default('0'),
  count: integer("count").default(0),
  attribution1dClick: integer("attribution_1d_click").default(0),
  attribution7dClick: integer("attribution_7d_click").default(0),
  attribution28dClick: integer("attribution_28d_click").default(0),
  attribution1dView: integer("attribution_1d_view").default(0),
  attribution7dView: integer("attribution_7d_view").default(0),
  attribution28dView: integer("attribution_28d_view").default(0),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_actions_insight").on(table.insightId),
  index("idx_actions_ad").on(table.adId),
  index("idx_actions_type").on(table.actionType),
  // Add unique constraint for proper upsert behavior (attribution updates)
  unique("unique_action_insight_type").on(table.insightId, table.actionType),
]);

// AI insights generated by Mastra agents
export const aiInsights = pgTable("ai_insights", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  adAccountId: varchar("ad_account_id").references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  campaignId: varchar("campaign_id").references(() => campaigns.id, { onDelete: 'cascade' }),
  type: varchar("type").notNull(), // 'creative_performance', 'audience_optimization', 'budget_recommendation', etc.
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  confidence: decimal("confidence", { precision: 5, scale: 4 }), // 0.0 to 1.0
  impact: varchar("impact"), // 'high', 'medium', 'low'
  actionable: boolean("actionable").default(true),
  metadata: jsonb("metadata"), // Additional structured data
  isBookmarked: boolean("is_bookmarked").default(false),
  isArchived: boolean("is_archived").default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_insights_user").on(table.userId),
  index("idx_insights_account").on(table.adAccountId),
  index("idx_insights_type").on(table.type),
  index("idx_insights_created").on(table.createdAt),
]);

// Custom Audiences for retargeting
export const customAudiences = pgTable("custom_audiences", {
  id: varchar("id").primaryKey(),
  adAccountId: varchar("ad_account_id").notNull().references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  description: text("description"),
  approximateCount: integer("approximate_count"),
  audienceType: varchar("audience_type"), // WEBSITE, CUSTOMER_LIST, MOBILE_APP, etc.
  dataSource: varchar("data_source"),
  deliveryStatus: varchar("delivery_status"),
  operationStatus: varchar("operation_status"),
  permissionForActions: varchar("permission_for_actions"),
  pixelId: varchar("pixel_id"),
  retentionDays: integer("retention_days"),
  rule: jsonb("rule"),
  subtype: varchar("subtype"), // CUSTOM, LOOKALIKE, etc.
  metaCreatedTime: timestamp("meta_created_time"),
  metaUpdatedTime: timestamp("meta_updated_time"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_custom_audiences_account").on(table.adAccountId),
  index("idx_custom_audiences_type").on(table.audienceType),
  index("idx_custom_audiences_subtype").on(table.subtype),
]);

// Saved Audiences for reusable targeting
export const savedAudiences = pgTable("saved_audiences", {
  id: varchar("id").primaryKey(),
  adAccountId: varchar("ad_account_id").notNull().references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  targeting: jsonb("targeting").notNull(),
  approximateCount: integer("approximate_count"),
  permissionForActions: varchar("permission_for_actions"),
  metaCreatedTime: timestamp("meta_created_time"),
  metaUpdatedTime: timestamp("meta_updated_time"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_saved_audiences_account").on(table.adAccountId),
]);

// Lead Forms for lead generation campaigns
export const leadForms = pgTable("lead_forms", {
  id: varchar("id").primaryKey(),
  pageId: varchar("page_id").notNull(),
  adAccountId: varchar("ad_account_id").references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  questions: jsonb("questions"),
  privacyPolicyUrl: varchar("privacy_policy_url"),
  followUpActionUrl: varchar("follow_up_action_url"),
  status: varchar("status"),
  leadsCount: integer("leads_count").default(0),
  metaCreatedTime: timestamp("meta_created_time"),
  metaUpdatedTime: timestamp("meta_updated_time"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_lead_forms_page").on(table.pageId),
  index("idx_lead_forms_account").on(table.adAccountId),
  index("idx_lead_forms_status").on(table.status),
]);

// Business Assets (Pages, Pixels, etc.)
export const businessAssets = pgTable("business_assets", {
  id: varchar("id").primaryKey(),
  businessAccountId: varchar("business_account_id").notNull().references(() => metaBusinessAccounts.id, { onDelete: 'cascade' }),
  assetType: varchar("asset_type").notNull(), // page, pixel, product_catalog
  assetId: varchar("asset_id").notNull(),
  name: varchar("name").notNull(),
  category: varchar("category"),
  accessToken: varchar("access_token"),
  instagramBusinessAccount: varchar("instagram_business_account"),
  code: text("code"), // For pixels
  lastFiredTime: timestamp("last_fired_time"), // For pixels
  productCount: integer("product_count"), // For catalogs
  vertical: varchar("vertical"), // For catalogs
  metadata: jsonb("metadata"),
  metaCreatedTime: timestamp("meta_created_time"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_business_assets_business").on(table.businessAccountId),
  index("idx_business_assets_type").on(table.assetType),
  index("idx_business_assets_asset_id").on(table.assetId),
]);

// Enhanced Insights with Breakdowns (Demographics, Placement, etc.)
export const insightBreakdowns = pgTable("insight_breakdowns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  insightId: varchar("insight_id").notNull().references(() => adInsights.id, { onDelete: 'cascade' }),
  breakdownType: varchar("breakdown_type").notNull(), // age, gender, country, placement, etc.
  breakdownValue: varchar("breakdown_value").notNull(), // 25-34, male, US, facebook_feed, etc.
  impressions: bigint("impressions", { mode: 'number' }).default(0),
  clicks: bigint("clicks", { mode: 'number' }).default(0),
  spend: decimal("spend", { precision: 12, scale: 2 }).default('0'),
  reach: bigint("reach", { mode: 'number' }).default(0),
  frequency: decimal("frequency", { precision: 8, scale: 4 }),
  cpc: decimal("cpc", { precision: 10, scale: 4 }),
  cpm: decimal("cpm", { precision: 10, scale: 4 }),
  ctr: decimal("ctr", { precision: 8, scale: 6 }),
  conversions: decimal("conversions", { precision: 10, scale: 4 }).default('0'),
  publisherPlatform: varchar("publisher_platform"), // facebook, instagram, messenger, audience_network
  platformPosition: varchar("platform_position"), // feed, story, right_column, etc.
  impressionDevice: varchar("impression_device"), // desktop, mobile
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_breakdown_insight").on(table.insightId),
  index("idx_breakdown_type").on(table.breakdownType),
  index("idx_breakdown_value").on(table.breakdownValue),
  index("idx_breakdown_platform").on(table.publisherPlatform),
]);

// Data sync jobs tracking
export const syncJobs = pgTable("sync_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  adAccountId: varchar("ad_account_id").notNull().references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  jobType: varchar("job_type").notNull(), // 'campaigns', 'insights', 'creatives', 'audiences', 'lead_forms', 'business_assets', 'full_sync'
  status: varchar("status").notNull().default('pending'), // 'pending', 'running', 'completed', 'failed'
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"),
  recordsProcessed: integer("records_processed").default(0),
  totalRecords: integer("total_records"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_sync_jobs_user").on(table.userId),
  index("idx_sync_jobs_account").on(table.adAccountId),
  index("idx_sync_jobs_status").on(table.status),
  index("idx_sync_jobs_created").on(table.createdAt),
]);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  metaBusinessAccounts: many(metaBusinessAccounts),
  aiInsights: many(aiInsights),
  syncJobs: many(syncJobs),
}));

export const metaBusinessAccountsRelations = relations(metaBusinessAccounts, ({ one, many }) => ({
  user: one(users, {
    fields: [metaBusinessAccounts.userId],
    references: [users.id],
  }),
  adAccounts: many(metaAdAccounts),
}));

export const metaAdAccountsRelations = relations(metaAdAccounts, ({ one, many }) => ({
  businessAccount: one(metaBusinessAccounts, {
    fields: [metaAdAccounts.businessAccountId],
    references: [metaBusinessAccounts.id],
  }),
  campaigns: many(campaigns),
  creatives: many(creatives),
  insights: many(adInsights),
  customAudiences: many(customAudiences),
  savedAudiences: many(savedAudiences),
  leadForms: many(leadForms),
  pixelEvents: many(pixelEvents),
  pixelStats: many(pixelStats),
  customConversions: many(customConversions),
  syncJobs: many(syncJobs),
}));

export const campaignsRelations = relations(campaigns, ({ one, many }) => ({
  adAccount: one(metaAdAccounts, {
    fields: [campaigns.adAccountId],
    references: [metaAdAccounts.id],
  }),
  adSets: many(adSets),
  insights: many(adInsights),
  aiInsights: many(aiInsights),
}));

export const adSetsRelations = relations(adSets, ({ one, many }) => ({
  campaign: one(campaigns, {
    fields: [adSets.campaignId],
    references: [campaigns.id],
  }),
  ads: many(ads),
  insights: many(adInsights),
}));

export const adsRelations = relations(ads, ({ one, many }) => ({
  adSet: one(adSets, {
    fields: [ads.adSetId],
    references: [adSets.id],
  }),
  insights: many(adInsights),
  actions: many(adActions),
}));

export const creativesRelations = relations(creatives, ({ one }) => ({
  adAccount: one(metaAdAccounts, {
    fields: [creatives.adAccountId],
    references: [metaAdAccounts.id],
  }),
}));

export const adInsightsRelations = relations(adInsights, ({ one, many }) => ({
  adAccount: one(metaAdAccounts, {
    fields: [adInsights.adAccountId],
    references: [metaAdAccounts.id],
  }),
  campaign: one(campaigns, {
    fields: [adInsights.campaignId],
    references: [campaigns.id],
  }),
  adSet: one(adSets, {
    fields: [adInsights.adSetId],
    references: [adSets.id],
  }),
  ad: one(ads, {
    fields: [adInsights.adId],
    references: [ads.id],
  }),
  actions: many(adActions),
}));

export const adActionsRelations = relations(adActions, ({ one }) => ({
  insight: one(adInsights, {
    fields: [adActions.insightId],
    references: [adInsights.id],
  }),
  ad: one(ads, {
    fields: [adActions.adId],
    references: [ads.id],
  }),
}));

export const aiInsightsRelations = relations(aiInsights, ({ one }) => ({
  user: one(users, {
    fields: [aiInsights.userId],
    references: [users.id],
  }),
  adAccount: one(metaAdAccounts, {
    fields: [aiInsights.adAccountId],
    references: [metaAdAccounts.id],
  }),
  campaign: one(campaigns, {
    fields: [aiInsights.campaignId],
    references: [campaigns.id],
  }),
}));

export const syncJobsRelations = relations(syncJobs, ({ one }) => ({
  user: one(users, {
    fields: [syncJobs.userId],
    references: [users.id],
  }),
  adAccount: one(metaAdAccounts, {
    fields: [syncJobs.adAccountId],
    references: [metaAdAccounts.id],
  }),
}));

// Additional relations for new tables
export const customAudiencesRelations = relations(customAudiences, ({ one }) => ({
  adAccount: one(metaAdAccounts, {
    fields: [customAudiences.adAccountId],
    references: [metaAdAccounts.id],
  }),
}));

export const savedAudiencesRelations = relations(savedAudiences, ({ one }) => ({
  adAccount: one(metaAdAccounts, {
    fields: [savedAudiences.adAccountId],
    references: [metaAdAccounts.id],
  }),
}));

export const leadFormsRelations = relations(leadForms, ({ one }) => ({
  adAccount: one(metaAdAccounts, {
    fields: [leadForms.adAccountId],
    references: [metaAdAccounts.id],
  }),
}));

export const businessAssetsRelations = relations(businessAssets, ({ one }) => ({
  businessAccount: one(metaBusinessAccounts, {
    fields: [businessAssets.businessAccountId],
    references: [metaBusinessAccounts.id],
  }),
}));

export const insightBreakdownsRelations = relations(insightBreakdowns, ({ one }) => ({
  insight: one(adInsights, {
    fields: [insightBreakdowns.insightId],
    references: [adInsights.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMetaBusinessAccountSchema = createInsertSchema(metaBusinessAccounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMetaAdAccountSchema = createInsertSchema(metaAdAccounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCampaignSchema = createInsertSchema(campaigns).omit({
  lastSyncAt: true,
});

export const insertAdSetSchema = createInsertSchema(adSets).omit({
  lastSyncAt: true,
});

export const insertAdSchema = createInsertSchema(ads).omit({
  lastSyncAt: true,
});

export const insertCreativeSchema = createInsertSchema(creatives).omit({
  lastSyncAt: true,
});

export const insertAdInsightSchema = createInsertSchema(adInsights).omit({
  id: true,
  createdAt: true,
});

export const insertAdActionSchema = createInsertSchema(adActions).omit({
  id: true,
  createdAt: true,
});

export const insertAiInsightSchema = createInsertSchema(aiInsights).omit({
  id: true,
  createdAt: true,
});

export const insertSyncJobSchema = createInsertSchema(syncJobs).omit({
  id: true,
  createdAt: true,
});

// Account setup and AI customization tables
export const accountSettings = pgTable("account_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  adAccountId: varchar("ad_account_id").notNull().references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  
  // Company and business information
  companyName: varchar("company_name"),
  industry: varchar("industry"),
  companySize: varchar("company_size"), // 'startup', 'small', 'medium', 'enterprise'
  businessGoals: text("business_goals"),
  brandGuidelines: text("brand_guidelines"),
  targetCustomers: text("target_customers"),
  competitiveAdvantages: text("competitive_advantages"),
  
  // AI customization settings
  aiTone: varchar("ai_tone").default('professional'), // 'professional', 'casual', 'technical', 'creative'
  responseLength: varchar("response_length").default('balanced'), // 'concise', 'balanced', 'detailed'
  includeRecommendations: boolean("include_recommendations").default(true),
  focusAreas: jsonb("focus_areas").default('[]'), // Array of focus areas like 'creative', 'audience', 'budget'
  
  // Default metrics preferences
  defaultMetrics: jsonb("default_metrics").default('["impressions", "clicks", "ctr", "spend", "conversions"]'),
  dashboardLayout: varchar("dashboard_layout").default('grid'), // 'grid', 'list', 'cards'
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_account_settings_user").on(table.userId),
  index("idx_account_settings_ad_account").on(table.adAccountId),
  unique("unique_user_ad_account_settings").on(table.userId, table.adAccountId),
]);

export const customMetrics = pgTable("custom_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  adAccountId: varchar("ad_account_id").notNull().references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  
  // Metric definition
  name: varchar("name").notNull(),
  description: text("description"),
  numerator: varchar("numerator").notNull(), // Field name for numerator
  denominator: varchar("denominator"), // Field name for denominator (optional for simple metrics)
  formula: text("formula"), // Custom formula if more complex than simple division
  
  // Display settings
  displayFormat: varchar("display_format").default('number'), // 'number', 'percentage', 'currency'
  decimalPlaces: integer("decimal_places").default(2),
  isActive: boolean("is_active").default(true),
  
  // Categorization
  category: varchar("category").default('custom'), // 'performance', 'efficiency', 'roi', 'custom'
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_custom_metrics_user").on(table.userId),
  index("idx_custom_metrics_ad_account").on(table.adAccountId),
  index("idx_custom_metrics_active").on(table.isActive),
]);

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type MetaBusinessAccount = typeof metaBusinessAccounts.$inferSelect;
export type InsertMetaBusinessAccount = z.infer<typeof insertMetaBusinessAccountSchema>;
export type MetaAdAccount = typeof metaAdAccounts.$inferSelect;
export type InsertMetaAdAccount = z.infer<typeof insertMetaAdAccountSchema>;
export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type AdSet = typeof adSets.$inferSelect;
export type InsertAdSet = z.infer<typeof insertAdSetSchema>;
export type Ad = typeof ads.$inferSelect;
export type InsertAd = z.infer<typeof insertAdSchema>;
export type Creative = typeof creatives.$inferSelect;
export type InsertCreative = z.infer<typeof insertCreativeSchema>;
export type AdInsight = typeof adInsights.$inferSelect;
export type InsertAdInsight = z.infer<typeof insertAdInsightSchema>;
export type AdAction = typeof adActions.$inferSelect;
export type InsertAdAction = z.infer<typeof insertAdActionSchema>;
export type AiInsight = typeof aiInsights.$inferSelect;
export type InsertAiInsight = z.infer<typeof insertAiInsightSchema>;
export type SyncJob = typeof syncJobs.$inferSelect;
export type InsertSyncJob = z.infer<typeof insertSyncJobSchema>;

// New data types
export type CustomAudience = typeof customAudiences.$inferSelect;
export type InsertCustomAudience = typeof customAudiences.$inferInsert;
export type SavedAudience = typeof savedAudiences.$inferSelect;
export type InsertSavedAudience = typeof savedAudiences.$inferInsert;
export type LeadForm = typeof leadForms.$inferSelect;
export type InsertLeadForm = typeof leadForms.$inferInsert;
export type BusinessAsset = typeof businessAssets.$inferSelect;
export type InsertBusinessAsset = typeof businessAssets.$inferInsert;
export type InsightBreakdown = typeof insightBreakdowns.$inferSelect;
export type InsertInsightBreakdown = typeof insightBreakdowns.$inferInsert;

// Pixel Events - Comprehensive Facebook/Meta Pixel event tracking
export const pixelEvents = pgTable("pixel_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pixelId: varchar("pixel_id").notNull(),
  adAccountId: varchar("ad_account_id").references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  eventName: varchar("event_name").notNull(), // PageView, ViewContent, AddToCart, Purchase, Lead, etc.
  eventId: varchar("event_id"), // Unique event identifier for deduplication
  eventTime: timestamp("event_time").notNull(),
  actionSource: varchar("action_source").notNull(), // website, app, email, chat, etc.
  eventSourceUrl: varchar("event_source_url"),
  userAgent: text("user_agent"),
  ipAddress: varchar("ip_address"),
  
  // User Data for enhanced matching
  hashedEmail: varchar("hashed_email"),
  hashedPhone: varchar("hashed_phone"),
  hashedFirstName: varchar("hashed_first_name"),
  hashedLastName: varchar("hashed_last_name"),
  fbc: varchar("fbc"), // Facebook click ID
  fbp: varchar("fbp"), // Facebook browser ID
  externalId: varchar("external_id"),
  
  // Custom Data - E-commerce specific
  value: decimal("value", { precision: 12, scale: 2 }),
  currency: varchar("currency", { length: 3 }),
  contentName: varchar("content_name"),
  contentCategory: varchar("content_category"),
  contentIds: jsonb("content_ids"), // Array of product IDs
  contentType: varchar("content_type"),
  numItems: integer("num_items"),
  
  // Attribution Windows
  attribution1dClick: integer("attribution_1d_click").default(0),
  attribution7dClick: integer("attribution_7d_click").default(0),
  attribution28dClick: integer("attribution_28d_click").default(0),
  attribution1dView: integer("attribution_1d_view").default(0),
  attribution7dView: integer("attribution_7d_view").default(0),
  attribution28dView: integer("attribution_28d_view").default(0),
  
  // Event Match Quality
  matchQualityScore: decimal("match_quality_score", { precision: 5, scale: 4 }), // 0.0 to 1.0
  deduplicationStatus: varchar("deduplication_status"), // unique, duplicate, processed
  
  // Additional metadata
  customData: jsonb("custom_data"),
  testEventCode: varchar("test_event_code"), // For testing purposes
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_pixel_events_pixel").on(table.pixelId),
  index("idx_pixel_events_account").on(table.adAccountId),
  index("idx_pixel_events_name").on(table.eventName),
  index("idx_pixel_events_time").on(table.eventTime),
  index("idx_pixel_events_event_id").on(table.eventId),
  // Composite indexes for common queries
  index("idx_pixel_events_pixel_time").on(table.pixelId, table.eventTime),
  index("idx_pixel_events_pixel_name").on(table.pixelId, table.eventName),
]);

// Pixel Stats - Aggregated pixel performance data  
export const pixelStats = pgTable("pixel_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pixelId: varchar("pixel_id").notNull(),
  adAccountId: varchar("ad_account_id").references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  dateStart: timestamp("date_start").notNull(),
  dateEnd: timestamp("date_end").notNull(),
  
  // Event totals by type
  totalEvents: bigint("total_events", { mode: 'number' }).default(0),
  pageViews: bigint("page_views", { mode: 'number' }).default(0),
  viewContent: bigint("view_content", { mode: 'number' }).default(0),
  addToCart: bigint("add_to_cart", { mode: 'number' }).default(0),
  purchases: bigint("purchases", { mode: 'number' }).default(0),
  leads: bigint("leads", { mode: 'number' }).default(0),
  completeRegistrations: bigint("complete_registrations", { mode: 'number' }).default(0),
  initiateCheckout: bigint("initiate_checkout", { mode: 'number' }).default(0),
  addToWishlist: bigint("add_to_wishlist", { mode: 'number' }).default(0),  
  searches: bigint("searches", { mode: 'number' }).default(0),
  customEvents: bigint("custom_events", { mode: 'number' }).default(0),
  
  // Conversion metrics
  totalConversionValue: decimal("total_conversion_value", { precision: 12, scale: 2 }).default('0'),
  averageOrderValue: decimal("average_order_value", { precision: 10, scale: 2 }),
  conversionRate: decimal("conversion_rate", { precision: 6, scale: 4 }),
  
  // Event Match Quality metrics
  averageMatchQuality: decimal("average_match_quality", { precision: 5, scale: 4 }),
  highQualityEvents: bigint("high_quality_events", { mode: 'number' }).default(0),
  lowQualityEvents: bigint("low_quality_events", { mode: 'number' }).default(0),
  
  // Deduplication stats
  duplicateEvents: bigint("duplicate_events", { mode: 'number' }).default(0),
  deduplicationRate: decimal("deduplication_rate", { precision: 5, scale: 4 }),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_pixel_stats_pixel").on(table.pixelId),
  index("idx_pixel_stats_account").on(table.adAccountId),
  index("idx_pixel_stats_date_start").on(table.dateStart),
  // Composite indexes
  index("idx_pixel_stats_pixel_date").on(table.pixelId, table.dateStart),
]);

// Custom Conversions - Meta's custom conversion rules
export const customConversions = pgTable("custom_conversions", {
  id: varchar("id").primaryKey(),
  adAccountId: varchar("ad_account_id").notNull().references(() => metaAdAccounts.id, { onDelete: 'cascade' }),
  pixelId: varchar("pixel_id").notNull(),
  name: varchar("name").notNull(),
  description: text("description"),
  
  // Conversion Rules
  eventType: varchar("event_type").notNull(), // STANDARD_EVENT, CUSTOM_EVENT, URL
  rule: jsonb("rule").notNull(), // Conversion rule configuration
  
  // Attribution Settings
  defaultConversionValue: decimal("default_conversion_value", { precision: 12, scale: 2 }),
  conversionValueCurrency: varchar("conversion_value_currency", { length: 3 }),
  
  // Performance Data
  totalConversions: bigint("total_conversions", { mode: 'number' }).default(0),
  totalConversionValue: decimal("total_conversion_value", { precision: 12, scale: 2 }).default('0'),
  
  // Status and metadata
  isActive: boolean("is_active").default(true),
  creationTime: timestamp("creation_time"),
  metaUpdatedTime: timestamp("meta_updated_time"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_custom_conversions_account").on(table.adAccountId),
  index("idx_custom_conversions_pixel").on(table.pixelId),
  index("idx_custom_conversions_type").on(table.eventType),
  index("idx_custom_conversions_active").on(table.isActive),
]);

// New types for pixel tracking
export type PixelEvent = typeof pixelEvents.$inferSelect;
export type InsertPixelEvent = typeof pixelEvents.$inferInsert;
export type PixelStats = typeof pixelStats.$inferSelect;
export type InsertPixelStats = typeof pixelStats.$inferInsert;
export type CustomConversion = typeof customConversions.$inferSelect;
export type InsertCustomConversion = typeof customConversions.$inferInsert;

// Insert schemas for new tables
export const insertAccountSettingsSchema = createInsertSchema(accountSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCustomMetricSchema = createInsertSchema(customMetrics).omit({
  id: true,  
  createdAt: true,
  updatedAt: true,
});

// Account Settings & Custom Metrics types
export type AccountSettings = typeof accountSettings.$inferSelect;
export type InsertAccountSettings = z.infer<typeof insertAccountSettingsSchema>;
export type CustomMetric = typeof customMetrics.$inferSelect;
export type InsertCustomMetric = z.infer<typeof insertCustomMetricSchema>;
