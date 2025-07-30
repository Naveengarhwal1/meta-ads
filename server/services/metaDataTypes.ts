/**
 * Complete Meta Ads Data Types Analysis
 * Based on research of Meta Marketing API v21.0 and meta-ads-mcp implementation
 */

export interface MetaDataTypesAnalysis {
  // Currently implemented
  implemented: {
    campaigns: boolean;
    adSets: boolean; 
    ads: boolean;
    creatives: boolean; // exists but not syncing properly
    insights: boolean;
  };
  
  // Missing high-priority data types
  missing: {
    customAudiences: boolean;
    lookailikeAudiences: boolean;
    savedAudiences: boolean;
    leadForms: boolean;
    productCatalogs: boolean;
    placementInsights: boolean;
    audienceInsights: boolean;
    customConversions: boolean;
    businessAssets: boolean;
    attributionData: boolean;
  };
  
  // Missing breakdown data (demographic insights)
  missingBreakdowns: {
    ageGender: boolean;
    geography: boolean;
    devicePlatform: boolean;
    placement: boolean;
    timeOfDay: boolean;
  };
}

/**
 * Priority Implementation Plan
 */
export const implementationPlan = {
  immediate: [
    'Fix creatives sync (already implemented)',
    'Add Custom Audiences (retargeting)',
    'Add Placement Insights (Facebook vs Instagram performance)',
    'Add Age/Gender/Location breakdowns for insights'
  ],
  
  highPriority: [
    'Lookalike Audiences (audience expansion)',
    'Lead Forms (lead generation campaigns)', 
    'Custom Conversions (conversion tracking)',
    'Business Assets (Pages, Pixels)'
  ],
  
  mediumPriority: [
    'Product Catalogs (dynamic ads)',
    'Saved Audiences (targeting templates)',
    'Attribution Data (conversion attribution)',
    'Audience Insights (demographics)'
  ]
};

/**
 * Meta Graph API Endpoints for Missing Data Types
 */
export const apiEndpoints = {
  // Audiences
  customAudiences: '/{ad_account_id}/customaudiences',
  lookailikeAudiences: '/{ad_account_id}/customaudiences?subtype=LOOKALIKE', 
  savedAudiences: '/{ad_account_id}/saved_audiences',
  
  // Lead Generation
  leadForms: '/{page_id}/leadgen_forms',
  leads: '/{form_id}/leads',
  
  // Business Assets
  businessAssets: '/{business_id}/owned_ad_accounts',
  pages: '/{business_id}/owned_pages',
  pixels: '/{business_id}/owned_pixels',
  
  // Product Catalogs
  catalogs: '/{business_id}/owned_product_catalogs',
  products: '/{catalog_id}/products',
  
  // Enhanced Insights with Breakdowns
  insightsWithBreakdowns: '/{object_id}/insights?breakdowns=age,gender,country,placement',
  
  // Conversion Tracking
  customConversions: '/{ad_account_id}/customconversions',
  conversionsAPI: '/{pixel_id}/events' // Server-side tracking
};

export default {
  implementationPlan,
  apiEndpoints
};