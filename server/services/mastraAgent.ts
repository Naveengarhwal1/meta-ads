import { Agent, Mastra } from "@mastra/core";
import { openai } from "@ai-sdk/openai";
import { storage } from "../storage";
import type { InsertAiInsight } from "@shared/schema";

interface AnalysisContext {
  adAccount: any;
  campaigns: any[];
  insights: any[];
  creatives: any[];
}

class MastraAgentService {
  private mastra: Mastra | null = null;
  private analyticsAgent: Agent | null = null;
  private creativeAgent: Agent | null = null;
  private performanceAgent: Agent | null = null;

  async initialize(): Promise<void> {
    try {
      const openaiApiKey = process.env.OPENAI_API_KEY;
      if (!openaiApiKey) {
        console.warn("OpenAI API key not found. AI insights will be disabled.");
        return;
      }

      // Initialize analytics agent
      this.analyticsAgent = new Agent({
        name: "Meta Ads Analytics Agent",
        instructions: `You are an expert Meta Ads analytics specialist. Your role is to:
        
        1. Analyze campaign performance data and identify trends
        2. Spot optimization opportunities in spending and targeting
        3. Identify high and low performing campaigns, ad sets, and ads
        4. Suggest budget reallocation strategies
        5. Detect seasonal patterns and anomalies
        
        Always provide:
        - Clear, actionable insights
        - Specific data points to support your findings
        - Confidence level for each recommendation
        - Impact assessment (high, medium, low)
        
        Keep insights concise but comprehensive, focusing on ROI improvement.`,
        model: openai("gpt-4o-mini"),
      });

      // Initialize creative analysis agent
      this.creativeAgent = new Agent({
        name: "Creative Performance Agent",
        instructions: `You are a Meta Ads creative performance expert. Your focus is on:
        
        1. Analyzing creative performance patterns across images, videos, and copy
        2. Identifying winning creative elements (colors, themes, CTAs, formats)
        3. Spotting creative fatigue and refresh opportunities
        4. Recommending creative testing strategies
        5. Analyzing audience response to different creative styles
        
        Provide insights on:
        - Top performing creative themes and elements
        - Creative refresh recommendations
        - A/B testing opportunities
        - Audience-creative alignment insights
        
        Always be specific about visual elements, messaging themes, and performance metrics.`,
        model: openai("gpt-4o-mini"),
      });

      // Initialize performance optimization agent
      this.performanceAgent = new Agent({
        name: "Performance Optimization Agent",
        instructions: `You are a Meta Ads performance optimization specialist focused on:
        
        1. ROAS and conversion optimization analysis
        2. Audience targeting effectiveness evaluation
        3. Bid strategy and budget optimization recommendations
        4. Funnel performance analysis
        5. Attribution and conversion path insights
        
        Always provide:
        - Specific optimization actions
        - Expected impact quantification
        - Timeline for implementation
        - Risk assessment for changes
        
        Focus on driving measurable improvements in key performance indicators.`,
        model: openai("gpt-4o-mini"),
      });

      // Initialize Mastra with agents
      this.mastra = new Mastra({
        agents: {
          analyticsAgent: this.analyticsAgent,
          creativeAgent: this.creativeAgent,
          performanceAgent: this.performanceAgent,
        },
      });

      console.log("Mastra AI agents initialized successfully");
    } catch (error) {
      console.error("Failed to initialize Mastra agents:", error);
    }
  }

  async getStatus(): Promise<{ status: string; agents: string[] }> {
    if (!this.mastra) {
      return { status: 'disabled', agents: [] };
    }

    return {
      status: 'active',
      agents: ['analyticsAgent', 'creativeAgent', 'performanceAgent']
    };
  }

  async generateInsights(userId: string, adAccountId: string): Promise<any[]> {
    if (!this.mastra || !this.analyticsAgent || !this.creativeAgent || !this.performanceAgent) {
      console.log("Mastra agents not available, skipping insight generation");
      return [];
    }

    try {
      console.log(`Generating AI insights for ad account ${adAccountId}`);

      // Gather context data
      const context = await this.gatherAnalysisContext(userId, adAccountId);
      
      if (!context.insights.length) {
        console.log("No performance data available for insight generation");
        return [];
      }

      const insights: any[] = [];

      // Generate analytics insights
      try {
        const analyticsInsights = await this.generateAnalyticsInsights(context);
        insights.push(...analyticsInsights);
      } catch (error) {
        console.error("Error generating analytics insights:", error);
      }

      // Generate creative insights
      try {
        const creativeInsights = await this.generateCreativeInsights(context);
        insights.push(...creativeInsights);
      } catch (error) {
        console.error("Error generating creative insights:", error);
      }

      // Generate performance insights
      try {
        const performanceInsights = await this.generatePerformanceInsights(context);
        insights.push(...performanceInsights);
      } catch (error) {
        console.error("Error generating performance insights:", error);
      }

      // Store insights in database
      const storedInsights = [];
      for (const insight of insights) {
        try {
          const stored = await storage.createAiInsight({
            userId,
            adAccountId,
            campaignId: insight.campaignId || null,
            type: insight.type,
            title: insight.title,
            description: insight.description,
            confidence: insight.confidence ? insight.confidence.toString() : null,
            impact: insight.impact,
            actionable: insight.actionable !== false,
            metadata: insight.metadata || {},
          });
          storedInsights.push(stored);
        } catch (error) {
          console.error("Error storing insight:", error);
        }
      }

      console.log(`Generated and stored ${storedInsights.length} AI insights`);
      return storedInsights;

    } catch (error) {
      console.error("Error generating insights:", error);
      throw error;
    }
  }

  private async gatherAnalysisContext(userId: string, adAccountId: string): Promise<AnalysisContext> {
    const [adAccount, campaigns, insights, creatives] = await Promise.all([
      storage.getMetaAdAccount(adAccountId),
      storage.getCampaignsByAdAccount(adAccountId),
      storage.getInsightsByAdAccount(adAccountId, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)), // Last 30 days
      storage.getCreativesByAdAccount(adAccountId),
    ]);

    return {
      adAccount,
      campaigns,
      insights,
      creatives,
    };
  }

  private async generateAnalyticsInsights(context: AnalysisContext): Promise<any[]> {
    if (!this.analyticsAgent) return [];

    const analyticsPrompt = `Analyze the following Meta Ads performance data and provide actionable insights:

Ad Account: ${context.adAccount?.accountName || 'Unknown'}
Time Period: Last 30 days
Campaigns: ${context.campaigns.length}
Performance Records: ${context.insights.length}

PERFORMANCE SUMMARY:
${this.formatInsightsSummary(context.insights)}

CAMPAIGN BREAKDOWN:
${this.formatCampaignBreakdown(context.campaigns, context.insights)}

Please provide 2-3 key insights focusing on:
1. Top performing campaigns and why they're succeeding
2. Underperforming areas that need attention
3. Budget optimization opportunities

Format each insight as JSON with: type, title, description, confidence (0-1), impact (high/medium/low), actionable (boolean), campaignId (if applicable), metadata (additional data).`;

    try {
      const response = await this.analyticsAgent.generate(analyticsPrompt);
      return this.parseInsightsResponse(response.text, 'analytics');
    } catch (error) {
      console.error("Analytics agent error:", error);
      return [];
    }
  }

  private async generateCreativeInsights(context: AnalysisContext): Promise<any[]> {
    if (!this.creativeAgent) return [];

    const creativePrompt = `Analyze the creative performance data and provide insights on what's working:

Creatives Available: ${context.creatives.length}
Performance Data: ${context.insights.length} records

CREATIVE PERFORMANCE:
${this.formatCreativePerformance(context.creatives, context.insights)}

TOP PERFORMING CREATIVES:
${await this.getTopCreativesByPerformance(context)}

Please provide 1-2 insights focusing on:
1. Creative elements that are driving performance
2. Creative refresh opportunities
3. Visual or copy patterns to replicate

Format as JSON with same structure as analytics insights.`;

    try {
      const response = await this.creativeAgent.generate(creativePrompt);
      return this.parseInsightsResponse(response.text, 'creative_performance');
    } catch (error) {
      console.error("Creative agent error:", error);
      return [];
    }
  }

  private async generatePerformanceInsights(context: AnalysisContext): Promise<any[]> {
    if (!this.performanceAgent) return [];

    const performancePrompt = `Analyze conversion and ROAS optimization opportunities:

CONVERSION METRICS:
${this.formatConversionMetrics(context.insights)}

AUDIENCE PERFORMANCE:
Based on campaign targeting and performance data, identify opportunities.

OPTIMIZATION OPPORTUNITIES:
${this.formatOptimizationOpportunities(context.insights)}

Please provide 1-2 insights focusing on:
1. ROAS improvement opportunities
2. Audience targeting optimizations
3. Bid strategy recommendations

Format as JSON with same structure.`;

    try {
      const response = await this.performanceAgent.generate(performancePrompt);
      return this.parseInsightsResponse(response.text, 'performance_optimization');
    } catch (error) {
      console.error("Performance agent error:", error);
      return [];
    }
  }

  private formatInsightsSummary(insights: any[]): string {
    const totalSpend = insights.reduce((sum, i) => sum + (parseFloat(i.spend) || 0), 0);
    const totalImpressions = insights.reduce((sum, i) => sum + (i.impressions || 0), 0);
    const totalClicks = insights.reduce((sum, i) => sum + (i.clicks || 0), 0);
    const totalConversions = insights.reduce((sum, i) => sum + (parseFloat(i.conversions) || 0), 0);
    const avgCtr = totalImpressions > 0 ? (totalClicks / totalImpressions * 100).toFixed(2) : '0';
    const avgCpc = totalClicks > 0 ? (totalSpend / totalClicks).toFixed(2) : '0';

    return `
- Total Spend: $${totalSpend.toFixed(2)}
- Total Impressions: ${totalImpressions.toLocaleString()}
- Total Clicks: ${totalClicks.toLocaleString()}
- Total Conversions: ${totalConversions.toFixed(1)}
- Average CTR: ${avgCtr}%
- Average CPC: $${avgCpc}`;
  }

  private formatCampaignBreakdown(campaigns: any[], insights: any[]): string {
    return campaigns.slice(0, 5).map(campaign => {
      const campaignInsights = insights.filter(i => i.campaignId === campaign.id);
      const spend = campaignInsights.reduce((sum, i) => sum + (parseFloat(i.spend) || 0), 0);
      const conversions = campaignInsights.reduce((sum, i) => sum + (parseFloat(i.conversions) || 0), 0);
      
      return `- ${campaign.name}: $${spend.toFixed(2)} spend, ${conversions.toFixed(1)} conversions, ${campaign.status} status`;
    }).join('\n');
  }

  private formatCreativePerformance(creatives: any[], insights: any[]): string {
    return `Total Creatives: ${creatives.length}
Active Creatives: ${creatives.filter(c => c.isActive).length}
With Video: ${creatives.filter(c => c.videoUrl).length}
With Images: ${creatives.filter(c => c.imageUrl).length}`;
  }

  private async getTopCreativesByPerformance(context: AnalysisContext): Promise<string> {
    try {
      const topCreatives = await storage.getTopPerformingCreatives(context.adAccount.id, 3);
      return topCreatives.map(tc => 
        `- ${tc.creative.name || 'Unnamed'}: ${tc.avgCtr}% CTR, ${tc.avgRoas}x ROAS`
      ).join('\n');
    } catch {
      return 'Performance data not available';
    }
  }

  private formatConversionMetrics(insights: any[]): string {
    const totalConversions = insights.reduce((sum, i) => sum + (parseFloat(i.conversions) || 0), 0);
    const totalConversionValue = insights.reduce((sum, i) => sum + (parseFloat(i.conversionValue) || 0), 0);
    const avgRoas = insights.filter(i => i.roas).reduce((sum, i) => sum + parseFloat(i.roas), 0) / insights.filter(i => i.roas).length || 0;

    return `
- Total Conversions: ${totalConversions.toFixed(1)}
- Total Conversion Value: $${totalConversionValue.toFixed(2)}
- Average ROAS: ${avgRoas.toFixed(2)}x`;
  }

  private formatOptimizationOpportunities(insights: any[]): string {
    const lowRoasInsights = insights.filter(i => i.roas && parseFloat(i.roas) < 1);
    const highSpendLowConversion = insights.filter(i => parseFloat(i.spend) > 100 && parseFloat(i.conversions) < 1);

    return `
- Low ROAS campaigns: ${lowRoasInsights.length}
- High spend, low conversion: ${highSpendLowConversion.length}
- Opportunities for bid optimization and audience refinement`;
  }

  private parseInsightsResponse(response: string, defaultType: string): any[] {
    try {
      // Try to extract JSON from the response
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }

      // Fallback: parse as individual JSON objects
      const insights = [];
      const lines = response.split('\n');
      
      for (const line of lines) {
        if (line.trim().startsWith('{') && line.trim().endsWith('}')) {
          try {
            const insight = JSON.parse(line.trim());
            if (insight.title && insight.description) {
              insights.push({
                type: defaultType,
                confidence: 0.8,
                impact: 'medium',
                actionable: true,
                ...insight
              });
            }
          } catch {
            // Skip invalid JSON lines
          }
        }
      }

      // If no JSON found, create a simple insight from the text
      if (insights.length === 0) {
        insights.push({
          type: defaultType,
          title: `${defaultType.replace('_', ' ')} Analysis`,
          description: response.substring(0, 500),
          confidence: 0.7,
          impact: 'medium',
          actionable: true,
        });
      }

      return insights;

    } catch (error) {
      console.error("Error parsing insights response:", error);
      return [{
        type: defaultType,
        title: "Analysis Generated",
        description: response.substring(0, 500),
        confidence: 0.5,
        impact: 'low',
        actionable: true,
      }];
    }
  }
}

export const mastraAgent = new MastraAgentService();
