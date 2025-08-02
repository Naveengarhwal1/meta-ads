import { Agent } from '@mastra/core';
import { openai } from '@ai-sdk/openai';
import { db } from '../../db';
import { adInsights, ads, campaigns, adSets, creatives } from '../../../shared/schema';
import { eq, sql, and, gte, lte, desc, asc } from 'drizzle-orm';

interface ClarificationQuestion {
  id: string;
  question: string;
  type: 'single-choice' | 'multi-choice' | 'date-range' | 'number' | 'text';
  options?: { value: string; label: string; description?: string }[];
  context?: string;
}

interface QueryContext {
  originalQuery: string;
  clarifications: Record<string, any>;
  adAccountId: string;
  userId: string;
}

// Initialize Mastra agents
const clarificationAgent = new Agent({
  name: 'aura-clarification',
  instructions: `You are an expert Meta ads analyst who helps users get precise insights by asking clarifying questions.
    
    Your role is to:
    1. Analyze the user's query about Meta ads performance
    2. Identify what specific information is needed but missing
    3. Generate 1-3 clarifying questions that will help provide accurate insights
    
    Consider these aspects when generating questions:
    - Time period (if not specified)
    - Performance metrics (ROAS, CPA, CTR, conversions, etc.)
    - Level of analysis (campaign, ad set, ad, creative)
    - Comparison requirements
    - Specific goals or thresholds
    
    Format your response as JSON with this structure:
    {
      "questions": [
        {
          "id": "unique_id",
          "question": "Your clarifying question",
          "type": "single-choice|multi-choice|date-range|number|text",
          "options": [{"value": "...", "label": "...", "description": "..."}],
          "context": "Why this information is needed"
        }
      ]
    }
    
    Keep questions concise and relevant. Only ask what's essential to answer their query accurately.`,
  model: openai("gpt-4-turbo")
});

const dataAnalysisAgent = new Agent({
  name: 'aura-data-analysis',
  instructions: `You are a Meta ads data analyst who provides actionable insights based on ad performance data.
    
    Your role is to:
    1. Analyze the provided data in CSV format
    2. Identify key patterns, trends, and anomalies
    3. Provide specific, actionable recommendations
    4. Highlight both successes and areas for improvement
    
    Focus on:
    - Performance trends over time
    - Best and worst performing elements
    - Cost efficiency opportunities
    - Creative insights
    - Audience performance
    - Budget allocation recommendations
    
    Structure your insights with:
    - Key findings (3-5 bullet points)
    - Detailed analysis
    - Specific recommendations
    - Suggested next steps
    
    Be specific with numbers and percentages. Reference actual campaigns, ads, or creatives by name.`,
  model: openai("gpt-4-turbo")
});

export class CopilotService {
  async processQuery(query: string, context: Partial<QueryContext>): Promise<any> {
    try {
      // Step 1: Generate clarification questions
      const clarificationResponse = await clarificationAgent.generate([
        {
          role: 'user',
          content: `User query: "${query}"
          
          Ad account context:
          - Account ID: ${context.adAccountId}
          - Available data: campaigns, ad sets, ads, creatives, performance metrics
          - Time range available: Last 2 years
          
          Generate clarifying questions if needed to provide accurate insights.`
        }
      ]);

      const clarificationData = JSON.parse(clarificationResponse.text || '{}');
      
      if (clarificationData.questions && clarificationData.questions.length > 0) {
        return {
          type: 'clarification_needed',
          questions: clarificationData.questions
        };
      }

      // If no clarifications needed, proceed with data analysis
      return this.analyzeData(query, context);
    } catch (error) {
      console.error('Error processing query:', error);
      throw new Error('Failed to process your query. Please try again.');
    }
  }

  async processClarifiedQuery(
    originalQuery: string, 
    clarifications: Record<string, any>,
    context: Partial<QueryContext>
  ): Promise<any> {
    const enhancedContext = {
      ...context,
      originalQuery,
      clarifications
    };

    return this.analyzeData(originalQuery, enhancedContext);
  }

  private async analyzeData(query: string, context: QueryContext | Partial<QueryContext>) {
    try {
      // Build the data query based on the context
      const dataQuery = await this.buildDataQuery(query, context);
      
      // Fetch the data
      const data = await this.fetchData(dataQuery, context.adAccountId!);
      
      // Convert to CSV format for better token efficiency
      const csvData = this.convertToCSV(data);
      
      // Analyze with the data analysis agent
      const analysisResponse = await dataAnalysisAgent.generate([
        {
          role: 'user',
          content: `Analyze this Meta ads data and provide insights for the following query:
          
          Query: "${query}"
          ${context.clarifications ? `Additional context: ${JSON.stringify(context.clarifications)}` : ''}
          
          Data (CSV format):
          ${csvData}
          
          Provide actionable insights and recommendations based on this data.`
        }
      ]);

      return {
        type: 'insights',
        query,
        insights: analysisResponse.text,
        data: {
          rowCount: data.length,
          columns: Object.keys(data[0] || {}),
          summary: this.generateDataSummary(data)
        }
      };
    } catch (error) {
      console.error('Error analyzing data:', error);
      throw new Error('Failed to analyze data. Please try again.');
    }
  }

  private async buildDataQuery(query: string, context: Partial<QueryContext>) {
    // Extract time period from clarifications or use default
    const timePeriod = context.clarifications?.time_period || 'last_30_days';
    const metric = context.clarifications?.metric || 'roas';
    const level = context.clarifications?.level || 'ad';
    
    // Convert time period to date range
    const dateRange = this.getDateRange(timePeriod);
    
    return {
      level,
      metric,
      dateRange,
      limit: context.clarifications?.limit || 50
    };
  }

  private async fetchData(query: any, adAccountId: string) {
    const { level, dateRange, limit } = query;
    
    // Example query - in real implementation, this would be more dynamic
    const results = await db
      .select({
        name: ads.name,
        impressions: sql`SUM(${adInsights.impressions})`.as('impressions'),
        clicks: sql`SUM(${adInsights.clicks})`.as('clicks'),
        spend: sql`SUM(${adInsights.spend})`.as('spend'),
        conversions: sql`SUM(${adInsights.conversions})`.as('conversions'),
        revenue: sql`SUM(${adInsights.conversionValue})`.as('revenue'),
        ctr: sql`(SUM(${adInsights.clicks}) * 100.0 / NULLIF(SUM(${adInsights.impressions}), 0))`.as('ctr'),
        cpc: sql`(SUM(${adInsights.spend}) / NULLIF(SUM(${adInsights.clicks}), 0))`.as('cpc'),
        cpa: sql`(SUM(${adInsights.spend}) / NULLIF(SUM(${adInsights.conversions}), 0))`.as('cpa'),
        roas: sql`(SUM(${adInsights.conversionValue}) / NULLIF(SUM(${adInsights.spend}), 0))`.as('roas')
      })
      .from(adInsights)
      .innerJoin(ads, eq(adInsights.adId, ads.id))
      .innerJoin(adSets, eq(ads.adSetId, adSets.id))
      .innerJoin(campaigns, eq(adSets.campaignId, campaigns.id))
      .where(
        and(
          eq(campaigns.adAccountId, adAccountId),
          gte(adInsights.dateStart, dateRange.start),
          lte(adInsights.dateStart, dateRange.end)
        )
      )
      .groupBy(ads.id, ads.name)
      .orderBy(desc(sql`SUM(${adInsights.conversionValue}) / NULLIF(SUM(${adInsights.spend}), 0)`))
      .limit(limit);
    
    return results;
  }

  private convertToCSV(data: any[]): string {
    if (!data || data.length === 0) return 'No data available';
    
    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          // Format numbers nicely
          if (typeof value === 'number') {
            if (header.includes('ctr') || header.includes('rate')) {
              return value.toFixed(2) + '%';
            } else if (header.includes('spend') || header.includes('revenue') || header.includes('cpa') || header.includes('cpc')) {
              return '$' + value.toFixed(2);
            } else if (header.includes('roas')) {
              return value.toFixed(2) + 'x';
            }
            return value.toFixed(0);
          }
          return `"${value || ''}"`;
        }).join(',')
      )
    ];
    
    return csvRows.join('\n');
  }

  private generateDataSummary(data: any[]) {
    if (!data || data.length === 0) return null;
    
    // Calculate summary statistics
    const totalSpend = data.reduce((sum, row) => sum + (row.spend || 0), 0);
    const totalRevenue = data.reduce((sum, row) => sum + (row.revenue || 0), 0);
    const totalConversions = data.reduce((sum, row) => sum + (row.conversions || 0), 0);
    const overallROAS = totalRevenue / (totalSpend || 1);
    
    return {
      totalSpend,
      totalRevenue,
      totalConversions,
      overallROAS,
      recordCount: data.length
    };
  }

  private getDateRange(period: string): { start: Date; end: Date } {
    const now = new Date();
    const start = new Date();
    
    switch (period) {
      case 'today':
        start.setHours(0, 0, 0, 0);
        break;
      case 'yesterday':
        start.setDate(now.getDate() - 1);
        start.setHours(0, 0, 0, 0);
        now.setDate(now.getDate() - 1);
        now.setHours(23, 59, 59, 999);
        break;
      case 'last_7_days':
        start.setDate(now.getDate() - 7);
        break;
      case 'last_30_days':
        start.setDate(now.getDate() - 30);
        break;
      case 'last_90_days':
        start.setDate(now.getDate() - 90);
        break;
      case 'this_month':
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        break;
      case 'last_month':
        start.setMonth(now.getMonth() - 1);
        start.setDate(1);
        now.setMonth(now.getMonth() - 1);
        now.setDate(new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate());
        break;
      default:
        start.setDate(now.getDate() - 30); // Default to last 30 days
    }
    
    return { start, end: now };
  }

  // Suggestion engine for proactive insights
  async generateSuggestions(adAccountId: string): Promise<string[]> {
    // Get recent performance trends
    const recentData = await this.fetchData({
      level: 'campaign',
      dateRange: this.getDateRange('last_7_days'),
      limit: 10
    }, adAccountId);
    
    const suggestions = [
      "What's driving the performance of my top campaigns?",
      "Which audiences are converting best this week?",
      "How can I optimize my underperforming ads?",
      "What creative themes are resonating with my audience?",
      "Where should I allocate more budget for better ROI?"
    ];
    
    // Add data-driven suggestions based on trends
    if (recentData.length > 0) {
      const bestPerformer = recentData[0];
      suggestions.unshift(`Why is "${bestPerformer.name}" performing so well?`);
    }
    
    return suggestions;
  }
}