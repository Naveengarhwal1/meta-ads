import { z } from "zod";
import axios from "axios";
import fs from "fs";
import FormData from "form-data";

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

// ==================== INSIGHTS TOOLS ====================

export const getInsightsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  objectId: z.string().describe("ID of campaign, ad set, ad, or account"),
  level: z.enum(["account", "campaign", "adset", "ad"]).describe("Insights level"),
  datePreset: z.string().optional().describe("Date preset (e.g., last_30d, this_month)"),
  timeRange: z.object({
    since: z.string(),
    until: z.string()
  }).optional().describe("Custom time range"),
  fields: z.array(z.string()).optional().describe("Specific fields to retrieve"),
  breakdowns: z.array(z.string()).optional().describe("Breakdown dimensions"),
});

export async function getInsights(input: z.infer<typeof getInsightsSchema>) {
  const { accessToken, objectId, level, datePreset, timeRange, fields, breakdowns } = input;
  
  const endpoint = `${objectId}/insights`;
  const params: any = {
    level,
    fields: fields?.join(",") || "impressions,clicks,spend,conversions,conversion_values,ctr,cpc,cpm,cpp,roas",
  };
  
  if (datePreset) {
    params.date_preset = datePreset;
  } else if (timeRange) {
    params.time_range = JSON.stringify(timeRange);
  }
  
  if (breakdowns && breakdowns.length > 0) {
    params.breakdowns = breakdowns.join(",");
  }
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { insights: data.data || [] };
}

// ==================== TARGETING TOOLS ====================

export const searchInterestsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  query: z.string().describe("Search keyword for interests"),
  limit: z.number().default(25).describe("Maximum number of results"),
});

export async function searchInterests(input: z.infer<typeof searchInterestsSchema>) {
  const { accessToken, query, limit } = input;
  
  const endpoint = "search";
  const params = {
    type: "adinterest",
    q: query,
    limit,
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { interests: data.data || [] };
}

export const getInterestSuggestionsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  interestIds: z.array(z.string()).describe("Existing interest IDs to base suggestions on"),
  limit: z.number().default(25).describe("Maximum number of suggestions"),
});

export async function getInterestSuggestions(input: z.infer<typeof getInterestSuggestionsSchema>) {
  const { accessToken, interestIds, limit } = input;
  
  const endpoint = "search";
  const params = {
    type: "adinterestsuggestion",
    interest_list: JSON.stringify(interestIds),
    limit,
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { suggestions: data.data || [] };
}

export const validateInterestsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  interests: z.array(z.string()).describe("Interest names or IDs to validate"),
});

export async function validateInterests(input: z.infer<typeof validateInterestsSchema>) {
  const { accessToken, interests } = input;
  
  const endpoint = "search";
  const params = {
    type: "adinterestvalid",
    interest_list: JSON.stringify(interests),
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { validatedInterests: data.data || [] };
}

export const searchBehaviorsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  query: z.string().optional().describe("Search query for behaviors"),
  limit: z.number().default(50).describe("Maximum number of results"),
});

export async function searchBehaviors(input: z.infer<typeof searchBehaviorsSchema>) {
  const { accessToken, query, limit } = input;
  
  const endpoint = "search";
  const params: any = {
    type: "adbehavior",
    limit,
  };
  
  if (query) params.q = query;
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { behaviors: data.data || [] };
}

export const searchDemographicsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  demographicType: z.enum(["education", "income", "life_events", "family_statuses", "industries", "politics"]).describe("Type of demographic data"),
  query: z.string().optional().describe("Search query"),
});

export async function searchDemographics(input: z.infer<typeof searchDemographicsSchema>) {
  const { accessToken, demographicType, query } = input;
  
  const typeMap: Record<string, string> = {
    education: "adeducationschool",
    income: "income",
    life_events: "adlifeevents",
    family_statuses: "family_statuses",
    industries: "industries",
    politics: "politics",
  };
  
  const endpoint = "search";
  const params: any = {
    type: typeMap[demographicType] || demographicType,
  };
  
  if (query) params.q = query;
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { demographics: data.data || [] };
}

export const searchGeoLocationsSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  query: z.string().describe("Location search query"),
  locationType: z.array(z.enum(["country", "region", "city", "zip", "geo_market", "electoral_district"])).optional(),
  limit: z.number().default(50).describe("Maximum number of results"),
});

export async function searchGeoLocations(input: z.infer<typeof searchGeoLocationsSchema>) {
  const { accessToken, query, locationType, limit } = input;
  
  const endpoint = "search";
  const params: any = {
    type: "adgeolocation",
    q: query,
    limit,
  };
  
  if (locationType && locationType.length > 0) {
    params.location_types = JSON.stringify(locationType);
  }
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { locations: data.data || [] };
}

// ==================== CREATIVE TOOLS ====================

export const uploadAdImageSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID"),
  imagePath: z.string().describe("Local path to the image file"),
  imageName: z.string().optional().describe("Name for the uploaded image"),
});

export async function uploadAdImage(input: z.infer<typeof uploadAdImageSchema>) {
  let { accessToken, accountId, imagePath, imageName } = input;
  
  if (!accountId.startsWith("act_")) {
    accountId = `act_${accountId}`;
  }
  
  const endpoint = `${accountId}/adimages`;
  
  // Create form data for image upload
  const form = new FormData();
  form.append("access_token", accessToken);
  form.append("bytes", fs.createReadStream(imagePath));
  if (imageName) {
    form.append("name", imageName);
  }
  
  try {
    const response = await axios.post(
      `${META_API_BASE_URL}/${endpoint}`,
      form,
      {
        headers: {
          ...form.getHeaders(),
        },
      }
    );
    
    return { imageHash: response.data.images ? Object.values(response.data.images)[0] : null };
  } catch (error: any) {
    console.error("Image upload failed:", error.response?.data || error.message);
    throw error;
  }
}

export const createAdCreativeSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID"),
  name: z.string().describe("Creative name"),
  title: z.string().describe("Ad title"),
  body: z.string().describe("Ad body text"),
  imageHash: z.string().describe("Hash of uploaded image"),
  linkUrl: z.string().describe("Destination URL"),
  pageId: z.string().describe("Facebook Page ID"),
  callToAction: z.string().optional().describe("Call to action type (e.g., LEARN_MORE, SHOP_NOW)"),
});

export async function createAdCreative(input: z.infer<typeof createAdCreativeSchema>) {
  let { accessToken, accountId, name, title, body, imageHash, linkUrl, pageId, callToAction } = input;
  
  if (!accountId.startsWith("act_")) {
    accountId = `act_${accountId}`;
  }
  
  const endpoint = `${accountId}/adcreatives`;
  const params = {
    name,
    object_story_spec: JSON.stringify({
      page_id: pageId,
      link_data: {
        link: linkUrl,
        message: body,
        name: title,
        image_hash: imageHash,
        call_to_action: callToAction ? { type: callToAction } : undefined,
      },
    }),
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params, "POST");
  return { creative: data };
}

export const getAccountPagesSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID"),
});

export async function getAccountPages(input: z.infer<typeof getAccountPagesSchema>) {
  let { accessToken, accountId } = input;
  
  if (!accountId.startsWith("act_")) {
    accountId = `act_${accountId}`;
  }
  
  const endpoint = `${accountId}/promote_pages`;
  const params = {
    fields: "id,name,picture,fan_count,category,is_published",
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { pages: data.data || [] };
}

export const getAdImageSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID"),
  imageHash: z.string().describe("Image hash to retrieve"),
});

export async function getAdImage(input: z.infer<typeof getAdImageSchema>) {
  let { accessToken, accountId, imageHash } = input;
  
  if (!accountId.startsWith("act_")) {
    accountId = `act_${accountId}`;
  }
  
  const endpoint = `${accountId}/adimages`;
  const params = {
    hashes: JSON.stringify([imageHash]),
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { images: data.data || [] };
}

export const saveAdImageLocallySchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  imageUrl: z.string().describe("URL of the ad image to save"),
  savePath: z.string().describe("Local path where to save the image"),
});

export async function saveAdImageLocally(input: z.infer<typeof saveAdImageLocallySchema>) {
  const { imageUrl, savePath } = input;
  
  try {
    const response = await axios({
      method: "GET",
      url: imageUrl,
      responseType: "stream",
    });
    
    const writer = fs.createWriteStream(savePath);
    response.data.pipe(writer);
    
    return new Promise((resolve, reject) => {
      writer.on("finish", () => resolve({ success: true, path: savePath }));
      writer.on("error", reject);
    });
  } catch (error: any) {
    console.error("Failed to save image:", error.message);
    throw error;
  }
}

// ==================== AUTHENTICATION TOOLS ====================

export const getLoginLinkSchema = z.object({
  appId: z.string().describe("Meta App ID"),
  redirectUri: z.string().describe("OAuth redirect URI"),
  scopes: z.array(z.string()).default(["ads_management", "ads_read", "business_management"]).describe("Required permissions"),
});

export async function getLoginLink(input: z.infer<typeof getLoginLinkSchema>) {
  const { appId, redirectUri, scopes } = input;
  
  const authUrl = `https://www.facebook.com/v22.0/dialog/oauth?` +
    `client_id=${appId}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&scope=${scopes.join(",")}` +
    `&response_type=code`;
  
  return { loginUrl: authUrl };
}

// ==================== BUDGET TOOLS ====================

export const createBudgetScheduleSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  campaignId: z.string().describe("Campaign ID"),
  schedules: z.array(z.object({
    startTime: z.string().describe("Schedule start time (ISO 8601)"),
    endTime: z.string().describe("Schedule end time (ISO 8601)"),
    budget: z.number().describe("Budget for this period in cents"),
  })).describe("Budget schedule periods"),
});

export async function createBudgetSchedule(input: z.infer<typeof createBudgetScheduleSchema>) {
  const { accessToken, campaignId, schedules } = input;
  
  const endpoint = campaignId;
  const params = {
    budget_schedule_specs: JSON.stringify(schedules.map(s => ({
      time_start: s.startTime,
      time_end: s.endTime,
      budget_value: s.budget,
    }))),
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params, "POST");
  return { success: true, campaign: data };
}

// ==================== ADS LIBRARY TOOLS ====================

export const searchAdsArchiveSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  searchTerms: z.string().optional().describe("Search terms"),
  pageIds: z.array(z.string()).optional().describe("Filter by page IDs"),
  countries: z.array(z.string()).optional().describe("Filter by countries (ISO codes)"),
  adActiveStatus: z.enum(["ALL", "ACTIVE", "INACTIVE"]).default("ALL"),
  limit: z.number().default(25).describe("Maximum number of results"),
});

export async function searchAdsArchive(input: z.infer<typeof searchAdsArchiveSchema>) {
  const { accessToken, searchTerms, pageIds, countries, adActiveStatus, limit } = input;
  
  const endpoint = "ads_archive";
  const params: any = {
    fields: "id,ad_creation_time,ad_creative_bodies,ad_creative_link_captions,ad_creative_link_descriptions,ad_creative_link_titles,ad_delivery_start_time,ad_delivery_stop_time,ad_snapshot_url,currency,funding_entity,impressions,page_id,page_name,publisher_platforms,spend",
    limit,
    ad_active_status: adActiveStatus,
  };
  
  if (searchTerms) params.search_terms = searchTerms;
  if (pageIds && pageIds.length > 0) params.search_page_ids = pageIds.join(",");
  if (countries && countries.length > 0) params.ad_reached_countries = JSON.stringify(countries);
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { archivedAds: data.data || [] };
}

// ==================== DUPLICATION TOOLS ====================

export const duplicateCampaignSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  campaignId: z.string().describe("Campaign ID to duplicate"),
  newName: z.string().describe("Name for the duplicated campaign"),
  duplicateAdSets: z.boolean().default(true).describe("Also duplicate ad sets"),
  duplicateAds: z.boolean().default(true).describe("Also duplicate ads"),
});

export async function duplicateCampaign(input: z.infer<typeof duplicateCampaignSchema>) {
  const { accessToken, campaignId, newName, duplicateAdSets, duplicateAds } = input;
  
  const endpoint = `${campaignId}/copies`;
  const params = {
    deep_copy: duplicateAdSets && duplicateAds,
    rename_options: JSON.stringify({
      rename_suffix: ` - ${newName}`,
    }),
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params, "POST");
  return { duplicatedCampaign: data };
}

export const duplicateAdSetSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  adsetId: z.string().describe("Ad set ID to duplicate"),
  campaignId: z.string().describe("Campaign ID where to place the duplicate"),
  newName: z.string().describe("Name for the duplicated ad set"),
  duplicateAds: z.boolean().default(true).describe("Also duplicate ads"),
});

export async function duplicateAdSet(input: z.infer<typeof duplicateAdSetSchema>) {
  const { accessToken, adsetId, campaignId, newName, duplicateAds } = input;
  
  const endpoint = `${adsetId}/copies`;
  const params = {
    campaign_id: campaignId,
    deep_copy: duplicateAds,
    rename_options: JSON.stringify({
      rename_suffix: ` - ${newName}`,
    }),
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params, "POST");
  return { duplicatedAdSet: data };
}

export const duplicateAdSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  adId: z.string().describe("Ad ID to duplicate"),
  adsetId: z.string().describe("Ad set ID where to place the duplicate"),
  newName: z.string().describe("Name for the duplicated ad"),
});

export async function duplicateAd(input: z.infer<typeof duplicateAdSchema>) {
  const { accessToken, adId, adsetId, newName } = input;
  
  const endpoint = `${adId}/copies`;
  const params = {
    adset_id: adsetId,
    rename_options: JSON.stringify({
      rename_suffix: ` - ${newName}`,
    }),
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params, "POST");
  return { duplicatedAd: data };
}

// ==================== REPORT TOOLS ====================

export const generateReportSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  accountId: z.string().describe("Meta Ads account ID"),
  reportType: z.enum(["performance", "demographics", "placement", "creative", "audience"]).describe("Type of report"),
  datePreset: z.string().default("last_30d").describe("Date preset"),
  level: z.enum(["account", "campaign", "adset", "ad"]).default("campaign"),
  breakdowns: z.array(z.string()).optional().describe("Breakdown dimensions"),
});

export async function generateReport(input: z.infer<typeof generateReportSchema>) {
  let { accessToken, accountId, reportType, datePreset, level, breakdowns } = input;
  
  if (!accountId.startsWith("act_")) {
    accountId = `act_${accountId}`;
  }
  
  const reportFieldsMap = {
    performance: "impressions,clicks,spend,conversions,conversion_values,ctr,cpc,cpm,roas",
    demographics: "impressions,clicks,spend,conversions,age,gender",
    placement: "impressions,clicks,spend,conversions,publisher_platform,platform_position",
    creative: "impressions,clicks,spend,conversions,ad_name,creative_name",
    audience: "impressions,clicks,spend,conversions,targeting",
  };
  
  const endpoint = `${accountId}/insights`;
  const params: any = {
    level,
    date_preset: datePreset,
    fields: reportFieldsMap[reportType],
  };
  
  if (breakdowns && breakdowns.length > 0) {
    params.breakdowns = breakdowns.join(",");
  }
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { report: data.data || [] };
}

// ==================== DEEP RESEARCH TOOLS ====================

export const searchMetaAdsDataSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  query: z.string().describe("Search query"),
  searchType: z.enum(["campaigns", "adsets", "ads", "creatives"]).describe("Type of data to search"),
  filters: z.object({
    status: z.string().optional(),
    objective: z.string().optional(),
    dateRange: z.object({
      since: z.string(),
      until: z.string(),
    }).optional(),
  }).optional(),
});

export async function searchMetaAdsData(input: z.infer<typeof searchMetaAdsDataSchema>) {
  const { accessToken, query, searchType, filters } = input;
  
  // This is a simplified implementation - in reality, you'd implement more sophisticated search
  const searchResults: any[] = [];
  
  // Search in campaigns, ad sets, ads, or creatives based on searchType
  // Apply filters and query matching
  // Return matching record IDs
  
  return { results: searchResults, count: searchResults.length };
}

export const fetchMetaAdsRecordSchema = z.object({
  accessToken: z.string().describe("Meta API access token"),
  recordId: z.string().describe("Record ID to fetch"),
  recordType: z.enum(["campaign", "adset", "ad", "creative"]).describe("Type of record"),
});

export async function fetchMetaAdsRecord(input: z.infer<typeof fetchMetaAdsRecordSchema>) {
  const { accessToken, recordId, recordType } = input;
  
  const fieldsMap = {
    campaign: "id,name,status,objective,budget_remaining,daily_budget,lifetime_budget,start_time,stop_time,created_time,updated_time",
    adset: "id,name,status,daily_budget,lifetime_budget,start_time,end_time,targeting,bid_amount,billing_event,optimization_goal",
    ad: "id,name,status,creative,created_time,updated_time,adset_id,campaign_id",
    creative: "id,name,title,body,call_to_action_type,object_story_spec,image_url,video_id",
  };
  
  const endpoint = recordId;
  const params = {
    fields: fieldsMap[recordType],
  };
  
  const data = await makeMetaApiRequest(endpoint, accessToken, params);
  return { record: data };
}