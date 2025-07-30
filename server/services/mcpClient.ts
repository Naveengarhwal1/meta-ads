import axios, { AxiosInstance } from 'axios';

interface MCPResponse<T = any> {
  status: 'success' | 'error';
  data?: T;
  error?: string;
}

interface AdAccountInfo {
  id: string;
  name: string;
  currency: string;
  timezone: string;
}

interface CampaignData {
  id: string;
  name: string;
  status: string;
  objective: string;
  buying_type?: string;
  daily_budget?: number;
  lifetime_budget?: number;
  start_time?: string;
  stop_time?: string;
  created_time: string;
  updated_time: string;
}

interface AdSetData {
  id: string;
  campaign_id: string;
  name: string;
  status: string;
  bid_strategy?: string;
  daily_budget?: number;
  lifetime_budget?: number;
  start_time?: string;
  end_time?: string;
  targeting?: any;
  bid_amount?: number;
  created_time: string;
  updated_time: string;
}

interface AdData {
  id: string;
  adset_id: string;
  name: string;
  status: string;
  creative?: any;
  bid_info?: any;
  targeting?: any;
  created_time: string;
  updated_time: string;
}

interface CreativeData {
  id: string;
  name?: string;
  title?: string;
  body?: string;
  image_url?: string;
  video_url?: string;
  call_to_action_type?: string;
  link_url?: string;
  object_story_spec?: any;
  created_time: string;
  updated_time: string;
}

interface InsightData {
  date_start: string;
  date_stop: string;
  ad_id?: string;
  adset_id?: string;
  campaign_id?: string;
  impressions?: number;
  clicks?: number;
  reach?: number;
  frequency?: number;
  spend?: number;
  cpc?: number;
  cpm?: number;
  ctr?: number;
  cpp?: number;
  conversions?: number;
  conversion_value?: number;
  cost_per_conversion?: number;
  video_views?: number;
  video_25_percent_complete_views?: number;
  video_50_percent_complete_views?: number;
  video_75_percent_complete_views?: number;
  video_100_percent_complete_views?: number;
  actions?: Array<{
    action_type: string;
    value?: number;
    count?: number;
    '1d_click'?: number;
    '7d_click'?: number;
    '28d_click'?: number;
    '1d_view'?: number;
    '7d_view'?: number;
    '28d_view'?: number;
  }>;
}

class MCPClient {
  private client: AxiosInstance;
  private baseUrl: string;
  private isInitialized = false;

  constructor() {
    this.baseUrl = process.env.MCP_SERVER_URL || 'http://localhost:3001';
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error('MCP Client Error:', error.response?.data || error.message);
        throw error;
      }
    );
  }

  async initialize(): Promise<void> {
    try {
      // Test connection to Meta Ads MCP server with a simple JSON-RPC call
      const testRequest = {
        jsonrpc: '2.0',
        id: '1',
        method: 'tools/list',
        params: {}
      };
      
      const response = await this.client.post('/', testRequest, {
        headers: {
          'Content-Type': 'application/json',
          'X-META-APP-ID': process.env.META_APP_ID || '',
        }
      });
      
      console.log('Meta Ads MCP Server connected successfully');
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to connect to Meta Ads MCP server:', error);
      console.log('MCP server might not be available. Some features will be limited.');
      // Don't throw error to allow app to start without MCP server
    }
  }

  async getStatus(): Promise<{ status: string; connected: boolean }> {
    try {
      const response = await this.client.get('/health');
      return { status: 'connected', connected: true };
    } catch (error) {
      return { status: 'disconnected', connected: false };
    }
  }

  private async makeRequest<T>(method: string, accessToken: string, params?: any): Promise<T> {
    if (!this.isInitialized) {
      throw new Error('MCP client not initialized');
    }

    try {
      const request = {
        jsonrpc: '2.0',
        id: Date.now().toString(),
        method: `tools/call`,
        params: {
          name: method,
          arguments: {
            access_token: accessToken,
            ...params,
          }
        }
      };

      const response = await this.client.post('/', request, {
        headers: {
          'Content-Type': 'application/json',
          'X-META-APP-ID': process.env.META_APP_ID || '',
        }
      });

      if (response.data.error) {
        throw new Error(response.data.error.message || 'MCP request failed');
      }

      // Parse the JSON response from the MCP tool
      const result = response.data.result?.content?.[0]?.text;
      if (result) {
        return JSON.parse(result);
      }
      
      return response.data.result as T;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`MCP request failed: ${error.response?.status} ${error.response?.statusText}`);
      }
      throw error;
    }
  }

  async getAdAccounts(accessToken: string): Promise<AdAccountInfo[]> {
    return await this.makeRequest<AdAccountInfo[]>('/mcp_meta_ads_get_ad_accounts', accessToken);
  }

  async getCampaigns(accessToken: string, adAccountId: string): Promise<CampaignData[]> {
    const result = await this.makeRequest<any>('get_campaigns', accessToken, {
      account_id: adAccountId,
    });
    return result.data || [];
  }

  async getAdSets(accessToken: string, campaignId: string): Promise<AdSetData[]> {
    return await this.makeRequest<AdSetData[]>('/mcp_meta_ads_get_adsets', accessToken, {
      campaign_id: campaignId,
    });
  }

  async getAds(accessToken: string, adSetId: string): Promise<AdData[]> {
    return await this.makeRequest<AdData[]>('/mcp_meta_ads_get_ads', accessToken, {
      adset_id: adSetId,
    });
  }

  async getCreatives(accessToken: string, adAccountId: string): Promise<CreativeData[]> {
    return await this.makeRequest<CreativeData[]>('/mcp_meta_ads_get_ad_creatives', accessToken, {
      ad_account_id: adAccountId,
    });
  }

  async getInsights(
    accessToken: string,
    adAccountId: string,
    level: 'account' | 'campaign' | 'adset' | 'ad' = 'campaign',
    dateStart?: string,
    dateEnd?: string,
    objectIds?: string[]
  ): Promise<InsightData[]> {
    const params: any = {
      ad_account_id: adAccountId,
      level,
    };

    if (dateStart) params.date_start = dateStart;
    if (dateEnd) params.date_end = dateEnd;
    if (objectIds) params.object_ids = objectIds;

    return await this.makeRequest<InsightData[]>('/mcp_meta_ads_get_insights', accessToken, params);
  }

  async getAdInsights(
    accessToken: string,
    adAccountId: string,
    adIds: string[],
    dateStart?: string,
    dateEnd?: string
  ): Promise<InsightData[]> {
    return await this.getInsights(accessToken, adAccountId, 'ad', dateStart, dateEnd, adIds);
  }

  async getCampaignInsights(
    accessToken: string,
    adAccountId: string,
    campaignIds: string[],
    dateStart?: string,
    dateEnd?: string
  ): Promise<InsightData[]> {
    return await this.getInsights(accessToken, adAccountId, 'campaign', dateStart, dateEnd, campaignIds);
  }

  async getAdSetInsights(
    accessToken: string,
    adAccountId: string,
    adSetIds: string[],
    dateStart?: string,
    dateEnd?: string
  ): Promise<InsightData[]> {
    return await this.getInsights(accessToken, adAccountId, 'adset', dateStart, dateEnd, adSetIds);
  }

  // Targeting search functions
  async searchInterests(accessToken: string, query: string): Promise<any[]> {
    return await this.makeRequest<any[]>('/mcp_meta_ads_search_interests', accessToken, {
      query,
    });
  }

  async getInterestSuggestions(accessToken: string, interestId: string): Promise<any[]> {
    return await this.makeRequest<any[]>('/mcp_meta_ads_get_interest_suggestions', accessToken, {
      interest_id: interestId,
    });
  }

  async validateInterests(accessToken: string, interestIds: string[]): Promise<any[]> {
    return await this.makeRequest<any[]>('/mcp_meta_ads_validate_interests', accessToken, {
      interest_ids: interestIds,
    });
  }

  async searchBehaviors(accessToken: string, query: string): Promise<any[]> {
    return await this.makeRequest<any[]>('/mcp_meta_ads_search_behaviors', accessToken, {
      query,
    });
  }

  async searchDemographics(accessToken: string, query: string): Promise<any[]> {
    return await this.makeRequest<any[]>('/mcp_meta_ads_search_demographics', accessToken, {
      query,
    });
  }

  async searchGeoLocations(accessToken: string, query: string, locationType?: string): Promise<any[]> {
    const params: any = { query };
    if (locationType) params.location_type = locationType;
    
    return await this.makeRequest<any[]>('/mcp_meta_ads_search_geo_locations', accessToken, params);
  }
}

export const mcpClient = new MCPClient();
