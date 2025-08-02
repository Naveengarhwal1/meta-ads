/**
 * Meta Graph API service based on meta-ads-mcp proven patterns
 * Implements the same field selections and request patterns used in the tested MCP implementation
 */

import axios, { AxiosInstance } from 'axios';

// Constants from meta-ads-mcp
const META_GRAPH_API_VERSION = "v22.0"; // Updated to v22.0 to match meta-ads-mcp
const META_GRAPH_API_BASE = `https://graph.facebook.com/${META_GRAPH_API_VERSION}`;
const USER_AGENT = "meta-ads-copilot/1.0";

interface GraphAPIError {
  message: string;
  code: number;
  error_subcode?: number;
  type?: string;
}

interface GraphAPIResponse<T> {
  data?: T[];
  error?: GraphAPIError;
  paging?: {
    cursors: {
      before: string;
      after: string;
    };
    next?: string;
    previous?: string;
  };
}

export class MetaGraphAPIError extends Error {
  constructor(public errorData: GraphAPIError) {
    super(errorData.message);
    this.name = 'MetaGraphAPIError';
  }
}

export class MetaGraphAPI {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: META_GRAPH_API_BASE,
      timeout: 30000,
      headers: {
        'User-Agent': USER_AGENT,
      },
    });

    // Response interceptor for error handling (based on meta-ads-mcp patterns)
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.data?.error) {
          const graphError = error.response.data.error;
          console.error('Meta Graph API Error:', graphError);
          
          // Auth error codes from meta-ads-mcp: 190, 102, 4
          if ([190, 102, 4].includes(graphError.code)) {
            console.warn(`Auth error detected (code: ${graphError.code}). Token may be invalid.`);
          }
          
          throw new MetaGraphAPIError(graphError);
        }
        throw error;
      }
    );
  }

  /**
   * Make API request with proper error handling
   */
  private async makeRequest<T>(
    endpoint: string,
    accessToken: string,
    params: Record<string, any> = {},
    method: 'GET' | 'POST' | 'DELETE' = 'GET'
  ): Promise<GraphAPIResponse<T>> {
    if (!accessToken) {
      throw new Error('Access token is required');
    }

    const requestParams = {
      ...params,
      access_token: accessToken,
    };

    // Convert objects to JSON strings for API (from meta-ads-mcp patterns)
    Object.keys(requestParams).forEach(key => {
      const value = requestParams[key as keyof typeof requestParams];
      if (typeof value === 'object' && value !== null) {
        (requestParams as any)[key] = JSON.stringify(value);
      }
    });

    console.log(`Meta API Request: ${method} ${endpoint}`);
    console.log(`Access token: ${accessToken ? accessToken.substring(0, 10) + '...' : 'missing'}`);
    console.log(`Request params:`, requestParams);

    try {
      const response = await this.client.request({
        method,
        url: endpoint,
        [method === 'GET' ? 'params' : 'data']: requestParams,
      });

      console.log(`Meta API Response status: ${response.status}`);
      console.log(`Meta API Response data count: ${response.data?.data?.length || 0}`);
      
      return response.data;
    } catch (error: any) {
      console.error(`Meta API request failed for ${endpoint}:`, error);
      if (error.response) {
        console.error(`Response status: ${error.response.status}`);
        console.error(`Response data:`, error.response.data);
      }
      throw error;
    }
  }

  /**
   * Get campaigns - based on meta-ads-mcp get_campaigns function
   */
  async getCampaigns(
    accessToken: string,
    adAccountId: string,
    limit: number = 100,
    statusFilter?: string,
    after?: string
  ) {
    const endpoint = `${adAccountId}/campaigns`;
    const params: Record<string, any> = {
      // Exact fields from meta-ads-mcp
      fields: "id,name,objective,status,daily_budget,lifetime_budget,buying_type,start_time,stop_time,created_time,updated_time,bid_strategy",
      limit,
    };

    if (statusFilter) {
      // API expects an array, encode it as a JSON string (from meta-ads-mcp)
      params.effective_status = JSON.stringify([statusFilter]);
    }

    if (after) {
      params.after = after;
    }

    return this.makeRequest(endpoint, accessToken, params);
  }

  /**
   * Get ad sets - based on meta-ads-mcp get_adsets function
   */
  async getAdSets(
    accessToken: string,
    campaignId: string,
    limit: number = 100,
    after?: string
  ) {
    const endpoint = `${campaignId}/adsets`;
    const params: Record<string, any> = {
      // Exact fields from meta-ads-mcp
      fields: "id,name,campaign_id,status,daily_budget,lifetime_budget,targeting,bid_amount,bid_strategy,optimization_goal,billing_event,start_time,end_time,created_time,updated_time,frequency_control_specs{event,interval_days,max_frequency}",
      limit,
    };

    if (after) {
      params.after = after;
    }

    return this.makeRequest(endpoint, accessToken, params);
  }

  /**
   * Get ads - based on meta-ads-mcp get_ads function
   */
  async getAds(
    accessToken: string,
    adSetId: string,
    limit: number = 100,
    after?: string
  ) {
    const endpoint = `${adSetId}/ads`;
    const params: Record<string, any> = {
      // Exact fields from meta-ads-mcp
      fields: "id,name,adset_id,campaign_id,status,creative,created_time,updated_time,bid_amount,conversion_domain,tracking_specs",
      limit,
    };

    if (after) {
      params.after = after;
    }

    return this.makeRequest(endpoint, accessToken, params);
  }

  /**
   * Get ad creatives - based on meta-ads-mcp patterns
   */
  async getAdCreatives(
    accessToken: string,
    adAccountId: string,
    limit: number = 100,
    after?: string
  ) {
    const endpoint = `${adAccountId}/adcreatives`;
    const params: Record<string, any> = {
      fields: "id,name,title,body,image_url,video_url,thumbnail_url,object_story_spec,call_to_action_type,url_tags,link_url,created_time,updated_time",
      limit,
    };

    if (after) {
      params.after = after;
    }

    return this.makeRequest(endpoint, accessToken, params);
  }

  /**
   * Get insights - based on meta-ads-mcp get_insights function
   */
  async getInsights(
    accessToken: string,
    objectId: string,
    level: 'ad' | 'adset' | 'campaign' | 'account' = 'ad',
    timeRange: string | { since: string; until: string } = 'last_7d',
    breakdown?: string,
    limit: number = 100,
    after?: string
  ) {
    const endpoint = `${objectId}/insights`;
    const params: Record<string, any> = {
      // Exact fields from meta-ads-mcp
      fields: "account_id,account_name,campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name,impressions,clicks,spend,cpc,cpm,ctr,reach,frequency,actions,conversions,unique_clicks,cost_per_action_type",
      level,
      limit,
    };

    // Handle time range based on type (from meta-ads-mcp patterns)
    if (typeof timeRange === 'object' && timeRange.since && timeRange.until) {
      params.time_range = JSON.stringify(timeRange);
    } else {
      params.date_preset = timeRange;
    }

    if (breakdown) {
      params.breakdowns = breakdown;
    }

    if (after) {
      params.after = after;
    }

    return this.makeRequest(endpoint, accessToken, params);
  }

  /**
   * Get ad accounts - for completeness
   */
  async getAdAccounts(
    accessToken: string,
    userId: string = 'me',
    limit: number = 100
  ) {
    const endpoint = `${userId}/adaccounts`;
    const params = {
      fields: "id,name,account_id,currency,timezone_name,business",
      limit,
    };

    return this.makeRequest(endpoint, accessToken, params);
  }

  /**
   * Get Custom Audiences - Critical for retargeting
   */
  async getCustomAudiences(
    accessToken: string,
    adAccountId: string,
    limit: number = 100,
    after?: string
  ) {
    const endpoint = `${adAccountId}/customaudiences`;
    const params: Record<string, any> = {
      fields: "id,name,description,audience_type,data_source,delivery_status,operation_status,permission_for_actions,pixel_id,retention_days,rule,subtype,created_time,updated_time",
      limit,
    };

    if (after) {
      params.after = after;
    }

    return this.makeRequest(endpoint, accessToken, params);
  }

  /**
   * Get Saved Audiences - Reusable targeting templates
   */
  async getSavedAudiences(
    accessToken: string,
    adAccountId: string, 
    limit: number = 100,
    after?: string
  ) {
    const endpoint = `${adAccountId}/saved_audiences`;
    const params: Record<string, any> = {
      fields: "id,name,targeting,approximate_count,permission_for_actions,created_time,updated_time",
      limit,
    };

    if (after) {
      params.after = after;
    }

    return this.makeRequest(endpoint, accessToken, params);
  }

  /**
   * Get Lead Forms - For lead generation campaigns
   */
  async getLeadForms(
    accessToken: string,
    pageId: string,
    limit: number = 100,
    after?: string
  ) {
    const endpoint = `${pageId}/leadgen_forms`;
    const params: Record<string, any> = {
      fields: "id,name,questions,privacy_policy_url,follow_up_action_url,created_time,updated_time,status,leads_count",
      limit,
    };

    if (after) {
      params.after = after;
    }

    return this.makeRequest(endpoint, accessToken, params);
  }

  /**
   * Get Enhanced Insights with Breakdowns - Demographics and placement data
   */
  async getInsightsWithBreakdowns(
    accessToken: string,
    objectId: string,
    level: 'ad' | 'adset' | 'campaign' | 'account' = 'ad',
    timeRange: string | { since: string; until: string } = 'last_7d',
    breakdowns: string[] = ['age', 'gender', 'country'], // Removed 'placement' - not valid
    limit: number = 100,
    after?: string
  ) {
    const endpoint = `${objectId}/insights`;
    const params: Record<string, any> = {
      // Enhanced fields including placement and demographic data
      fields: "account_id,account_name,campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name,impressions,clicks,spend,cpc,cpm,ctr,reach,frequency,actions,conversions,unique_clicks,cost_per_action_type,publisher_platform,platform_position,impression_device",
      level,
      limit,
    };

    // Handle time range
    if (typeof timeRange === 'object' && timeRange.since && timeRange.until) {
      params.time_range = JSON.stringify(timeRange);
    } else {
      params.date_preset = timeRange;
    }

    // Add breakdowns
    if (breakdowns.length > 0) {
      params.breakdowns = breakdowns.join(',');
    }

    if (after) {
      params.after = after;
    }

    return this.makeRequest(endpoint, accessToken, params);
  }

  /**
   * Get Business Assets - Pages, Pixels, etc.
   */
  async getBusinessAssets(
    accessToken: string,
    businessId: string,
    assetType: 'owned_ad_accounts' | 'owned_pages' | 'owned_pixels' | 'owned_product_catalogs',
    limit: number = 100
  ) {
    const endpoint = `${businessId}/${assetType}`;
    let fields = '';
    
    switch (assetType) {
      case 'owned_pages':
        fields = "id,name,category,access_token,instagram_business_account";
        break;
      case 'owned_pixels':
        fields = "id,name,code,creation_time,last_fired_time";
        break;
      case 'owned_product_catalogs':
        fields = "id,name,product_count,vertical,created_time";
        break;
      default:
        fields = "id,name,account_id,currency,timezone_name";
    }

    const params = { fields, limit };
    return this.makeRequest(endpoint, accessToken, params);
  }

  // Pixel Events API - Get pixel statistics and events
  async getPixelStats(
    accessToken: string,
    pixelId: string,
    aggregation: 'event_total_counts' | 'device_type_breakdown' | 'host_breakdown' = 'event_total_counts',
    limit: number = 100
  ) {
    const endpoint = `${pixelId}/stats`;
    const params = { aggregation, limit };
    return this.makeRequest(endpoint, accessToken, params);
  }

  // Get Custom Conversions for an ad account
  async getCustomConversions(
    accessToken: string,
    adAccountId: string,
    limit: number = 100
  ) {
    const endpoint = `${adAccountId}/customconversions`;
    const fields = "id,name,description,pixel_id,event_type,rule,default_conversion_value,creation_time,is_archived";
    const params = { fields, limit };
    return this.makeRequest(endpoint, accessToken, params);
  }

  // Get Pixel Events (via Graph API webhooks or server-side events)
  async getPixelEventStats(
    accessToken: string,
    pixelId: string,
    dateRange: { since: string; until?: string },
    eventTypes?: string[],
    limit: number = 100
  ) {
    const endpoint = `${pixelId}/stats`;
    const params: any = {
      aggregation: 'event_total_counts',
      start_time: dateRange.since,
      limit
    };
    
    if (dateRange.until) {
      params.end_time = dateRange.until;
    }
    
    if (eventTypes && eventTypes.length > 0) {
      params.event_types = eventTypes.join(',');
    }

    return this.makeRequest(endpoint, accessToken, params);
  }

  // Get Conversion Events with detailed breakdown
  async getConversionEvents(
    accessToken: string,
    adAccountId: string,
    dateRange: { since: string; until?: string },
    limit: number = 100
  ) {
    const endpoint = `act_${adAccountId}/activities`;
    const fields = "event_type,event_time,event_source_url,action_source,custom_data,user_data";
    const params: any = {
      fields,
      event_type: 'CONVERSIONS_API',
      since: dateRange.since,
      limit
    };
    
    if (dateRange.until) {
      params.until = dateRange.until;
    }

    return this.makeRequest(endpoint, accessToken, params);
  }
}

// Export singleton instance
export const metaGraphAPI = new MetaGraphAPI();