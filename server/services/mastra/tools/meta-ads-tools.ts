import { z } from "zod";
import axios from "axios";

// Meta API configuration
const META_API_BASE_URL = "https://graph.facebook.com/v22.0";

// Helper function to make Meta API requests
async function makeMetaApiRequest(
  endpoint: string,
  accessToken: string,
  params: any = {},
  method: "GET" | "POST" | "PUT" | "DELETE" = "GET"
) {
  try {
    const config: any = {
      method,
      url: `${META_API_BASE_URL}/${endpoint}`,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      params: method === "GET" ? params : undefined,
      data: method !== "GET" ? params : undefined,
    };

    const response = await axios(config);
    return response.data;
  } catch (error: any) {
    console.error(`Meta API request failed for ${endpoint}:`, error.response?.data || error.message);
    throw error;
  }
}

// ==================== ACCOUNT TOOLS ====================

// Tool schemas for validation
export const getAdAccountsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  userId: z.string().default("me").describe("Meta user ID or 'me' for current user"),
  limit: z.number().default(10).describe("Maximum number of accounts to return"),
});

export const getAccountInfoSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID (format: act_XXXXXXXXX)"),
});

// Tool functions
export async function getAdAccounts(input: z.infer<typeof getAdAccountsSchema>) {
  const { accessToken, userId, limit } = input;
  const endpoint = `${userId}/adaccounts`;
  const params = {
    fields: "id,name,account_id,account_status,amount_spent,balance,currency,age,business_city,business_country_code",
    limit,
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { accounts: data.data || [] };
}

export async function getAccountInfo(input: z.infer<typeof getAccountInfoSchema>) {
  let { accessToken, accountId } = input;
  
  // Ensure account_id has the 'act_' prefix
  if (!accountId.startsWith("act_")) {
    accountId = `act_${accountId}`;
  }
  
  const endpoint = accountId;
  const params = {
    fields: "id,name,account_id,account_status,amount_spent,balance,currency,age,funding_source_details,business_city,business_country_code,timezone_name,owner",
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { accountInfo: data };
}

// ==================== CAMPAIGN TOOLS ====================

// Campaign tool schemas
export const getCampaignsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID"),
  status: z.string().optional().describe("Filter by status (ACTIVE, PAUSED, etc.)"),
  limit: z.number().default(10).describe("Maximum number of campaigns to return"),
});

export const getCampaignDetailsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  campaignId: z.string().describe("Campaign ID"),
});

export const createCampaignSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID"),
  name: z.string().describe("Campaign name"),
  objective: z.string().describe("Campaign objective (LINK_CLICKS, CONVERSIONS, etc.)"),
  status: z.string().default("PAUSED").describe("Initial campaign status"),
  specialAdCategories: z.array(z.string()).optional().describe("Special ad categories if applicable"),
});

export const updateCampaignSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  campaignId: z.string().describe("Campaign ID to update"),
  name: z.string().optional().describe("New campaign name"),
  status: z.string().optional().describe("New campaign status"),
  dailyBudget: z.number().optional().describe("New daily budget in cents"),
  lifetimeBudget: z.number().optional().describe("New lifetime budget in cents"),
});

// Campaign tool functions
export async function getCampaigns(input: z.infer<typeof getCampaignsSchema>) {
  let { accessToken, accountId, status, limit } = input;
  
  if (!accountId.startsWith("act_")) {
    accountId = `act_${accountId}`;
  }
  
  const endpoint = `${accountId}/campaigns`;
  const params: any = {
    fields: "id,name,status,objective,budget_remaining,daily_budget,lifetime_budget,start_time,stop_time",
    limit,
  };
  
  if (status) {
    params.filtering = JSON.stringify([{ field: "status", operator: "IN", value: [status] }]);
  }
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { campaigns: data.data || [] };
}

export async function getCampaignDetails(input: z.infer<typeof getCampaignDetailsSchema>) {
  const { accessToken, campaignId } = input;
  const endpoint = campaignId;
  const params = {
    fields: "id,name,status,objective,budget_remaining,daily_budget,lifetime_budget,start_time,stop_time,created_time,updated_time,account_id",
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { campaign: data };
}

export async function createCampaign(input: z.infer<typeof createCampaignSchema>) {
  let { accessToken, accountId, name, objective, status, specialAdCategories } = input;
  
  if (!accountId.startsWith("act_")) {
    accountId = `act_${accountId}`;
  }
  
  const endpoint = `${accountId}/campaigns`;
  const params: any = {
    name,
    objective,
    status,
  };
  
  if (specialAdCategories && specialAdCategories.length > 0) {
    params.special_ad_categories = specialAdCategories;
  }
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params, "POST");
  return { campaign: data };
}

export async function updateCampaign(input: z.infer<typeof updateCampaignSchema>) {
  const { accessToken, campaignId, name, status, dailyBudget, lifetimeBudget } = input;
  const endpoint = campaignId;
  const params: any = {};
  
  if (name) params.name = name;
  if (status) params.status = status;
  if (dailyBudget) params.daily_budget = dailyBudget;
  if (lifetimeBudget) params.lifetime_budget = lifetimeBudget;
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params, "POST");
  return { success: true, campaign: data };
}

// ==================== AD SET TOOLS ====================

// Ad Set tool schemas
export const getAdSetsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID"),
  campaignId: z.string().optional().describe("Filter by campaign ID"),
  limit: z.number().default(10).describe("Maximum number of ad sets to return"),
});

export const getAdSetDetailsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  adsetId: z.string().describe("Ad set ID"),
});

export const createAdSetSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID"),
  campaignId: z.string().describe("Campaign ID"),
  name: z.string().describe("Ad set name"),
  dailyBudget: z.number().optional().describe("Daily budget in cents"),
  lifetimeBudget: z.number().optional().describe("Lifetime budget in cents"),
  startTime: z.string().optional().describe("Start time (ISO 8601)"),
  endTime: z.string().optional().describe("End time (ISO 8601)"),
  targeting: z.object({}).passthrough().describe("Targeting specification"),
  status: z.string().default("PAUSED").describe("Initial ad set status"),
});

export const updateAdSetSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  adsetId: z.string().describe("Ad set ID to update"),
  name: z.string().optional().describe("New ad set name"),
  status: z.string().optional().describe("New ad set status"),
  dailyBudget: z.number().optional().describe("New daily budget in cents"),
  lifetimeBudget: z.number().optional().describe("New lifetime budget in cents"),
  targeting: z.object({}).passthrough().optional().describe("New targeting specification"),
});

// Ad Set tool functions
export async function getAdSets(input: z.infer<typeof getAdSetsSchema>) {
  let { accessToken, accountId, campaignId, limit } = input;
  let endpoint: string;
  
  if (campaignId) {
    endpoint = `${campaignId}/adsets`;
  } else {
    if (!accountId.startsWith("act_")) {
      accountId = `act_${accountId}`;
    }
    endpoint = `${accountId}/adsets`;
  }
  
  const params = {
    fields: "id,name,status,daily_budget,lifetime_budget,start_time,end_time,targeting,bid_amount,billing_event,optimization_goal",
    limit,
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { adsets: data.data || [] };
}

export async function getAdSetDetails(input: z.infer<typeof getAdSetDetailsSchema>) {
  const { accessToken, adsetId } = input;
  const endpoint = adsetId;
  const params = {
    fields: "id,name,status,daily_budget,lifetime_budget,start_time,end_time,targeting,bid_amount,billing_event,optimization_goal,created_time,updated_time",
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { adset: data };
}

export async function createAdSet(input: z.infer<typeof createAdSetSchema>) {
  let { accessToken, accountId, campaignId, name, dailyBudget, lifetimeBudget, startTime, endTime, targeting, status } = input;
  
  if (!accountId.startsWith("act_")) {
    accountId = `act_${accountId}`;
  }
  
  const endpoint = `${accountId}/adsets`;
  const params: any = {
    campaign_id: campaignId,
    name,
    status,
    targeting: JSON.stringify(targeting),
    billing_event: "IMPRESSIONS",
    optimization_goal: "REACH",
  };
  
  if (dailyBudget) params.daily_budget = dailyBudget;
  if (lifetimeBudget) params.lifetime_budget = lifetimeBudget;
  if (startTime) params.start_time = startTime;
  if (endTime) params.end_time = endTime;
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params, "POST");
  return { adset: data };
}

export async function updateAdSet(input: z.infer<typeof updateAdSetSchema>) {
  const { accessToken, adsetId, name, status, dailyBudget, lifetimeBudget, targeting } = input;
  const endpoint = adsetId;
  const params: any = {};
  
  if (name) params.name = name;
  if (status) params.status = status;
  if (dailyBudget) params.daily_budget = dailyBudget;
  if (lifetimeBudget) params.lifetime_budget = lifetimeBudget;
  if (targeting) params.targeting = JSON.stringify(targeting);
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params, "POST");
  return { success: true, adset: data };
}

// ==================== AD TOOLS ====================

// Ad tool schemas
export const getAdsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID"),
  adsetId: z.string().optional().describe("Filter by ad set ID"),
  campaignId: z.string().optional().describe("Filter by campaign ID"),
  status: z.string().optional().describe("Filter by status"),
  limit: z.number().default(10).describe("Maximum number of ads to return"),
});

export const getAdDetailsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  adId: z.string().describe("Ad ID"),
});

export const createAdSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID"),
  adsetId: z.string().describe("Ad set ID"),
  name: z.string().describe("Ad name"),
  creativeId: z.string().describe("Creative ID to use"),
  status: z.string().default("PAUSED").describe("Initial ad status"),
});

export const updateAdSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  adId: z.string().describe("Ad ID to update"),
  name: z.string().optional().describe("New ad name"),
  status: z.string().optional().describe("New ad status"),
});

export const getAdCreativesSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  adId: z.string().describe("Ad ID"),
});

// Ad tool functions
export async function getAds(input: z.infer<typeof getAdsSchema>) {
  let { accessToken, accountId, adsetId, campaignId, status, limit } = input;
  let endpoint: string;
  
  if (adsetId) {
    endpoint = `${adsetId}/ads`;
  } else if (campaignId) {
    endpoint = `${campaignId}/ads`;
  } else {
    if (!accountId.startsWith("act_")) {
      accountId = `act_${accountId}`;
    }
    endpoint = `${accountId}/ads`;
  }
  
  const params: any = {
    fields: "id,name,status,creative,created_time,updated_time",
    limit,
  };
  
  if (status) {
    params.filtering = JSON.stringify([{ field: "status", operator: "IN", value: [status] }]);
  }
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { ads: data.data || [] };
}

export async function getAdDetails(input: z.infer<typeof getAdDetailsSchema>) {
  const { accessToken, adId } = input;
  const endpoint = adId;
  const params = {
    fields: "id,name,status,creative{id,name,title,body,call_to_action_type,object_story_spec},created_time,updated_time,adset_id,campaign_id",
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { ad: data };
}

export async function createAd(input: z.infer<typeof createAdSchema>) {
  let { accessToken, accountId, adsetId, name, creativeId, status } = input;
  
  if (!accountId.startsWith("act_")) {
    accountId = `act_${accountId}`;
  }
  
  const endpoint = `${accountId}/ads`;
  const params = {
    adset_id: adsetId,
    name,
    creative: { creative_id: creativeId },
    status,
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params, "POST");
  return { ad: data };
}

export async function updateAd(input: z.infer<typeof updateAdSchema>) {
  const { accessToken, adId, name, status } = input;
  const endpoint = adId;
  const params: any = {};
  
  if (name) params.name = name;
  if (status) params.status = status;
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params, "POST");
  return { success: true, ad: data };
}

export async function getAdCreatives(input: z.infer<typeof getAdCreativesSchema>) {
  const { accessToken, adId } = input;
  const endpoint = `${adId}/creative`;
  const params = {
    fields: "id,name,title,body,call_to_action_type,object_story_spec,image_url,video_id",
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { creative: data };
}