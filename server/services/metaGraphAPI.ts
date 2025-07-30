// Fallback Meta Graph API client for when MCP server is not available
import { getValidAccessToken } from "./metaAuth";

interface MetaCampaign {
  id: string;
  name: string;
  objective: string;
  status: string;
  daily_budget?: string;
  lifetime_budget?: string;
  created_time: string;
  updated_time: string;
}

interface MetaAdSet {
  id: string;
  name: string;
  campaign_id: string;
  status: string;
  daily_budget?: string;
  lifetime_budget?: string;
  targeting?: any;
  optimization_goal?: string;
  billing_event?: string;
  created_time: string;
  updated_time: string;
}

interface MetaAd {
  id: string;
  name: string;
  adset_id: string;
  status: string;
  creative?: { id: string };
  created_time: string;
  updated_time: string;
}

interface MetaCreative {
  id: string;
  name: string;
  title?: string;
  body?: string;
  link_url?: string;
  image_url?: string;
  video_url?: string;
  thumbnail_url?: string;
  object_type?: string;
  created_time: string;
}

interface MetaInsight {
  date_start: string;
  date_stop: string;
  impressions?: string;
  clicks?: string;
  spend?: string;
  reach?: string;
  frequency?: string;
  cpm?: string;
  cpc?: string;
  ctr?: string;
  actions?: Array<{
    action_type: string;
    value: string;
  }>;
}

export class MetaGraphAPI {
  private baseUrl = 'https://graph.facebook.com/v21.0';

  async getCampaigns(businessAccountId: string, adAccountId: string): Promise<MetaCampaign[]> {
    const accessToken = await getValidAccessToken(businessAccountId);
    const fields = 'id,name,objective,status,daily_budget,lifetime_budget,created_time,updated_time';
    
    try {
      const response = await fetch(
        `${this.baseUrl}/${adAccountId}/campaigns?fields=${fields}&access_token=${accessToken}&limit=500`
      );
      
      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to fetch campaigns: ${error}`);
      }
      
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error fetching campaigns from Meta Graph API:', error);
      throw error;
    }
  }

  async getAdSets(businessAccountId: string, adAccountId: string): Promise<MetaAdSet[]> {
    const accessToken = await getValidAccessToken(businessAccountId);
    const fields = 'id,name,campaign_id,status,daily_budget,lifetime_budget,targeting,optimization_goal,billing_event,created_time,updated_time';
    
    try {
      const response = await fetch(
        `${this.baseUrl}/${adAccountId}/adsets?fields=${fields}&access_token=${accessToken}&limit=500`
      );
      
      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to fetch ad sets: ${error}`);
      }
      
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error fetching ad sets from Meta Graph API:', error);
      throw error;
    }
  }

  async getAds(businessAccountId: string, adAccountId: string): Promise<MetaAd[]> {
    const accessToken = await getValidAccessToken(businessAccountId);
    const fields = 'id,name,adset_id,status,creative{id},created_time,updated_time';
    
    try {
      const response = await fetch(
        `${this.baseUrl}/${adAccountId}/ads?fields=${fields}&access_token=${accessToken}&limit=500`
      );
      
      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to fetch ads: ${error}`);
      }
      
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error fetching ads from Meta Graph API:', error);
      throw error;
    }
  }

  async getCreatives(businessAccountId: string, adAccountId: string): Promise<MetaCreative[]> {
    const accessToken = await getValidAccessToken(businessAccountId);
    const fields = 'id,name,title,body,link_url,image_url,video_url,thumbnail_url,object_type,created_time';
    
    try {
      const response = await fetch(
        `${this.baseUrl}/${adAccountId}/adcreatives?fields=${fields}&access_token=${accessToken}&limit=500`
      );
      
      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to fetch creatives: ${error}`);
      }
      
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error fetching creatives from Meta Graph API:', error);
      throw error;
    }
  }

  async getInsights(
    businessAccountId: string, 
    adAccountId: string, 
    dateStart: string, 
    dateEnd: string,
    level: 'account' | 'campaign' | 'adset' | 'ad' = 'account'
  ): Promise<MetaInsight[]> {
    const accessToken = await getValidAccessToken(businessAccountId);
    const fields = 'impressions,clicks,spend,reach,frequency,cpm,cpc,ctr,actions';
    const breakdowns = level !== 'account' ? `&level=${level}` : '';
    
    try {
      const response = await fetch(
        `${this.baseUrl}/${adAccountId}/insights?fields=${fields}&date_preset=custom&time_range={'since':'${dateStart}','until':'${dateEnd}'}${breakdowns}&access_token=${accessToken}&limit=500`
      );
      
      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to fetch insights: ${error}`);
      }
      
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error fetching insights from Meta Graph API:', error);
      throw error;
    }
  }
}

export const metaGraphAPI = new MetaGraphAPI();