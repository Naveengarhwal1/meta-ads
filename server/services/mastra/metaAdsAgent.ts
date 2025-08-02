import { Agent, Mastra } from "@mastra/core";
import { openai } from "@ai-sdk/openai";
import * as metaTools from "./tools/meta-ads-tools";
import * as metaAdvancedTools from "./tools/meta-ads-advanced-tools";

class MetaAdsAgentService {
  private mastra: Mastra | null = null;
  private metaAdsAgent: Agent | null = null;

  async initialize(): Promise<void> {
    try {
      const openaiApiKey = process.env.OPENAI_API_KEY;
      if (!openaiApiKey) {
        console.warn("OpenAI API key not found. Meta Ads agent will be disabled.");
        return;
      }

      // Initialize Meta Ads agent with all tools
      this.metaAdsAgent = new Agent({
        name: "Meta Ads API Agent",
        instructions: `You are a Meta Ads API specialist with direct access to the Meta Business API. Your role is to:
        
        1. Retrieve real-time data from Meta Ads API when database data is insufficient
        2. Access campaign, ad set, ad, and creative details directly from Meta
        3. Search and filter Meta Ads data with advanced criteria
        4. Retrieve insights and performance metrics with custom breakdowns
        5. Search for targeting options (interests, behaviors, demographics, locations)
        6. Upload images and create new creatives
        7. Duplicate campaigns, ad sets, and ads
        8. Generate comprehensive reports
        9. Access the Ads Library for competitive research
        
        When to use Meta API tools:
        - When user asks for data not available in the database
        - When user needs real-time or very recent data
        - When user wants to create or modify campaigns/ads
        - When searching for targeting options
        - When generating detailed reports with specific breakdowns
        
        Always:
        - Validate that you have the necessary access token before making API calls
        - Handle API errors gracefully and explain limitations
        - Provide clear feedback about what data was retrieved
        - Optimize API calls to avoid rate limits`,
        model: openai("gpt-4o-mini"),
      });

      // Initialize Mastra with the agent
      this.mastra = new Mastra({
        agents: {
          metaAds: this.metaAdsAgent,
        },
      });

      console.log("Meta Ads Mastra agent initialized successfully");
    } catch (error) {
      console.error("Failed to initialize Meta Ads agent:", error);
    }
  }

  async executeMetaApiCall(
    toolName: string,
    params: any,
    accessToken?: string
  ): Promise<any> {
    if (!this.metaAdsAgent) {
      throw new Error("Meta Ads agent not initialized");
    }

    // Add access token to params if provided
    if (accessToken) {
      params.accessToken = accessToken;
    }

    // Map tool names to actual functions
    const toolMap: Record<string, Function> = {
      // Account tools
      get_ad_accounts: metaTools.getAdAccounts,
      get_account_info: metaTools.getAccountInfo,
      
      // Campaign tools
      get_campaigns: metaTools.getCampaigns,
      get_campaign_details: metaTools.getCampaignDetails,
      create_campaign: metaTools.createCampaign,
      update_campaign: metaTools.updateCampaign,
      
      // Ad Set tools
      get_adsets: metaTools.getAdSets,
      get_adset_details: metaTools.getAdSetDetails,
      create_adset: metaTools.createAdSet,
      update_adset: metaTools.updateAdSet,
      
      // Ad tools
      get_ads: metaTools.getAds,
      get_ad_details: metaTools.getAdDetails,
      create_ad: metaTools.createAd,
      update_ad: metaTools.updateAd,
      get_ad_creatives: metaTools.getAdCreatives,
      
      // Insights tools
      get_insights: metaAdvancedTools.getInsights,
      
      // Targeting tools
      search_interests: metaAdvancedTools.searchInterests,
      get_interest_suggestions: metaAdvancedTools.getInterestSuggestions,
      validate_interests: metaAdvancedTools.validateInterests,
      search_behaviors: metaAdvancedTools.searchBehaviors,
      search_demographics: metaAdvancedTools.searchDemographics,
      search_geo_locations: metaAdvancedTools.searchGeoLocations,
      
      // Creative tools
      upload_ad_image: metaAdvancedTools.uploadAdImage,
      create_ad_creative: metaAdvancedTools.createAdCreative,
      get_account_pages: metaAdvancedTools.getAccountPages,
      get_ad_image: metaAdvancedTools.getAdImage,
      save_ad_image_locally: metaAdvancedTools.saveAdImageLocally,
      
      // Authentication tools
      get_login_link: metaAdvancedTools.getLoginLink,
      
      // Budget tools
      create_budget_schedule: metaAdvancedTools.createBudgetSchedule,
      
      // Ads Library tools
      search_ads_archive: metaAdvancedTools.searchAdsArchive,
      
      // Duplication tools
      duplicate_campaign: metaAdvancedTools.duplicateCampaign,
      duplicate_adset: metaAdvancedTools.duplicateAdSet,
      duplicate_ad: metaAdvancedTools.duplicateAd,
      
      // Report tools
      generate_report: metaAdvancedTools.generateReport,
      
      // Deep research tools
      search_meta_ads_data: metaAdvancedTools.searchMetaAdsData,
      fetch_meta_ads_record: metaAdvancedTools.fetchMetaAdsRecord,
    };

    const toolFunction = toolMap[toolName];
    if (!toolFunction) {
      throw new Error(`Unknown Meta API tool: ${toolName}`);
    }

    try {
      // Execute the tool function
      const result = await toolFunction(params);
      return result;
    } catch (error: any) {
      console.error(`Meta API call failed for ${toolName}:`, error);
      throw error;
    }
  }

  async analyzeWithMetaData(query: string, context: any): Promise<any> {
    if (!this.metaAdsAgent) {
      throw new Error("Meta Ads agent not initialized");
    }

    try {
      const response = await this.metaAdsAgent.generate([
        {
          role: "user",
          content: `Analyze this query and determine what Meta Ads API calls are needed:
          
          Query: "${query}"
          Context: ${JSON.stringify(context)}
          
          Determine:
          1. What data needs to be fetched from Meta API
          2. Which tools to use
          3. What parameters are needed
          4. How to combine the results for the best answer`,
        },
      ]);

      return response.text;
    } catch (error) {
      console.error("Error analyzing with Meta data:", error);
      throw error;
    }
  }

  // Helper method to validate access token
  async validateAccessToken(accessToken: string): Promise<boolean> {
    try {
      // Try a simple API call to validate the token
      await this.executeMetaApiCall("get_ad_accounts", { limit: 1 }, accessToken);
      return true;
    } catch (error) {
      console.error("Access token validation failed:", error);
      return false;
    }
  }

  // Get available tools for a given context
  getAvailableTools(): string[] {
    return [
      // Account tools
      "get_ad_accounts",
      "get_account_info",
      
      // Campaign tools
      "get_campaigns",
      "get_campaign_details",
      "create_campaign",
      "update_campaign",
      
      // Ad Set tools
      "get_adsets",
      "get_adset_details",
      "create_adset",
      "update_adset",
      
      // Ad tools
      "get_ads",
      "get_ad_details",
      "create_ad",
      "update_ad",
      "get_ad_creatives",
      
      // Insights tools
      "get_insights",
      
      // Targeting tools
      "search_interests",
      "get_interest_suggestions",
      "validate_interests",
      "search_behaviors",
      "search_demographics",
      "search_geo_locations",
      
      // Creative tools
      "upload_ad_image",
      "create_ad_creative",
      "get_account_pages",
      "get_ad_image",
      "save_ad_image_locally",
      
      // Authentication tools
      "get_login_link",
      
      // Budget tools
      "create_budget_schedule",
      
      // Ads Library tools
      "search_ads_archive",
      
      // Duplication tools
      "duplicate_campaign",
      "duplicate_adset",
      "duplicate_ad",
      
      // Report tools
      "generate_report",
      
      // Deep research tools
      "search_meta_ads_data",
      "fetch_meta_ads_record",
    ];
  }
}

// Export singleton instance
export const metaAdsAgentService = new MetaAdsAgentService();

// Initialize on module load
metaAdsAgentService.initialize().catch(console.error);