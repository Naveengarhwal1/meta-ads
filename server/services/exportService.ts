import { storage } from "../storage";
import type { AdInsight } from "@shared/schema";

export interface ExportOptions {
  adAccountId: string;
  metrics: string[];
  dateRange: {
    startDate: Date;
    endDate: Date;
  };
  format: 'csv' | 'json' | 'excel';
  groupBy?: 'campaign' | 'adset' | 'ad' | 'date';
}

export interface ExportResult {
  data: any[];
  filename: string;
  contentType: string;
  buffer?: Buffer;
}

export class ExportService {
  /**
   * Export metrics data in specified format
   */
  async exportMetrics(options: ExportOptions): Promise<ExportResult> {
    // Fetch insights data for the specified ad account and date range
    const insights = await this.getInsightsForExport(options);
    
    // Process and format the data based on groupBy option
    const processedData = this.processDataForExport(insights, options);
    
    // Generate export based on format
    switch (options.format) {
      case 'csv':
        return this.generateCSV(processedData, options);
      case 'json':
        return this.generateJSON(processedData, options);
      case 'excel':
        return this.generateExcel(processedData, options);
      default:
        throw new Error(`Unsupported export format: ${options.format}`);
    }
  }

  /**
   * Get insights data for export
   */
  private async getInsightsForExport(options: ExportOptions): Promise<AdInsight[]> {
    // Get insights within date range
    const insights = await storage.getInsightsByDateRange(
      options.adAccountId,
      options.dateRange.startDate,
      options.dateRange.endDate
    );

    return insights;
  }

  /**
   * Process data based on grouping and metrics selection
   */
  private processDataForExport(insights: AdInsight[], options: ExportOptions): any[] {
    if (!insights.length) return [];

    return insights.map(insight => {
      const row: any = {
        date: insight.dateStart,
        campaignId: insight.campaignId,
        adsetId: insight.adSetId,
        adId: insight.adId,
      };

      // Add selected metrics
      options.metrics.forEach(metric => {
        switch (metric) {
          case 'impressions':
            row.impressions = insight.impressions || 0;
            break;
          case 'clicks':
            row.clicks = insight.clicks || 0;
            break;
          case 'spend':
            row.spend = insight.spend || 0;
            break;
          case 'ctr':
            row.ctr = insight.ctr || 0;
            break;
          case 'cpc':
            row.cpc = insight.cpc || 0;
            break;
          case 'cpm':
            row.cpm = insight.cpm || 0;
            break;
          case 'reach':
            row.reach = insight.reach || 0;
            break;
          case 'frequency':
            row.frequency = insight.frequency || 0;
            break;
          case 'conversions':
            row.conversions = insight.conversions || 0;
            break;
          case 'unique_clicks':
            row.unique_clicks = insight.uniqueClicks || 0;
            break;
          case 'video_views':
            row.video_views = insight.videoViews || 0;
            break;
          case 'cost_per_conversion':
            row.cost_per_conversion = insight.costPerConversion || 0;
            break;
          case 'roas':
            row.roas = insight.roas || 0;
            break;
        }
      });

      return row;
    });
  }

  /**
   * Generate CSV export
   */
  private generateCSV(data: any[], options: ExportOptions): ExportResult {
    if (!data.length) {
      return {
        data: [],
        filename: `metrics-export-${Date.now()}.csv`,
        contentType: 'text/csv',
      };
    }

    // Generate CSV headers
    const headers = Object.keys(data[0]);
    const csvHeaders = headers.join(',');

    // Generate CSV rows
    const csvRows = data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Escape commas and quotes in CSV
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    );

    const csvContent = [csvHeaders, ...csvRows].join('\n');
    const timestamp = new Date().toISOString().split('T')[0];
    
    return {
      data: csvContent as any,
      filename: `metrics-export-${timestamp}.csv`,
      contentType: 'text/csv',
    };
  }

  /**
   * Generate JSON export
   */
  private generateJSON(data: any[], options: ExportOptions): ExportResult {
    const timestamp = new Date().toISOString().split('T')[0];
    
    const exportData = {
      exportedAt: new Date().toISOString(),
      adAccountId: options.adAccountId,
      dateRange: options.dateRange,
      metrics: options.metrics,
      totalRows: data.length,
      data: data
    };

    return {
      data: exportData as any,
      filename: `metrics-export-${timestamp}.json`,
      contentType: 'application/json',
    };
  }

  /**
   * Generate Excel export (simplified - would need xlsx library for full implementation)
   */
  private generateExcel(data: any[], options: ExportOptions): ExportResult {
    // For now, return CSV format with Excel MIME type
    // In production, you'd use a library like 'xlsx' to generate proper Excel files
    const csvResult = this.generateCSV(data, options);
    const timestamp = new Date().toISOString().split('T')[0];
    
    return {
      data: csvResult.data as any,
      filename: `metrics-export-${timestamp}.xlsx`,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  /**
   * Generate shareable report link
   */
  async generateShareableLink(options: ExportOptions): Promise<{
    shareId: string;
    shareUrl: string;
    expiresAt: Date;
  }> {
    // Generate unique share ID
    const shareId = `share_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Set expiration (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Store share configuration (you'd want to store this in database)
    // For now, we'll return the structure - implementation would store in a shares table
    
    return {
      shareId,
      shareUrl: `/api/shared-reports/${shareId}`,
      expiresAt,
    };
  }
}

export const exportService = new ExportService();