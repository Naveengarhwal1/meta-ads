import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { DataTableFilter, MetricChips } from "@/components/ui/data-table-filter";
import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ArrowUpDown, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAdAccount } from "@/contexts/AdAccountContext";

interface VideoCreativeData {
  id: string;
  name: string;
  description: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  duration: number;
  clicks: number;
  impressions: number;
  video_views: number;
  video_25_percent_views: number;
  video_50_percent_views: number;
  video_75_percent_views: number;
  video_100_percent_views: number;
  avg_watch_time: number;
  ctr: number;
  cpc: number;
  spend: number;
}

export default function VideoInsights() {
  const { selectedAdAccount } = useAdAccount();
  const [selectedMetrics, setSelectedMetrics] = useState([
    { id: "video_views", label: "Video Views" },
    { id: "video_25_percent_views", label: "25% Views" },
    { id: "video_50_percent_views", label: "50% Views" },
    { id: "video_75_percent_views", label: "75% Views" },
    { id: "video_100_percent_views", label: "100% Views" },
    { id: "avg_watch_time", label: "Avg Watch Time" },
    { id: "clicks", label: "Clicks" },
    { id: "ctr", label: "CTR" },
    { id: "spend", label: "Spend" },
  ]);

  const { data: tableData = [], isLoading } = useQuery<VideoCreativeData[]>({
    queryKey: ['/api/insights/video', selectedAdAccount?.id],
    enabled: !!selectedAdAccount,
  });

  const columns: ColumnDef<VideoCreativeData>[] = [
    {
      accessorKey: "name",
      header: "Creative",
      cell: ({ row }) => (
        <div className="flex items-start gap-3">
          <div className="w-20 h-12 bg-muted rounded flex items-center justify-center">
            <Video className="h-6 w-6 text-muted-foreground" />
          </div>
          <div>
            <div className="font-medium">{row.original.name}</div>
            <div className="text-sm text-muted-foreground">
              {row.original.description}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Duration: {row.original.duration}s
            </div>
          </div>
        </div>
      ),
    },
    ...selectedMetrics.map(metric => ({
      accessorKey: metric.id,
      header: ({ column }: any) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="whitespace-nowrap"
          >
            {metric.label}
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }: any) => {
        const value = row.getValue(metric.id);
        if (metric.id === "ctr") {
          return `${value}%`;
        } else if (metric.id === "cpc" || metric.id === "spend") {
          return `$${value.toFixed(2)}`;
        } else if (metric.id === "avg_watch_time") {
          return `${value}s`;
        }
        return value.toLocaleString();
      },
    })),
  ];

  const handleRemoveMetric = (metricId: string) => {
    setSelectedMetrics(prev => prev.filter(m => m.id !== metricId));
  };

  const filterConfig = {
    groupBy: [
      { value: "campaign", label: "Campaign" },
      { value: "ad_set", label: "Ad Set" },
      { value: "objective", label: "Objective" },
    ],
    breakdownBy: [
      { value: "none", label: "None" },
      { value: "age", label: "Age" },
      { value: "gender", label: "Gender" },
      { value: "platform", label: "Platform" },
      { value: "placement", label: "Placement" },
    ],
    mediaType: [
      { value: "all", label: "All Videos" },
      { value: "short", label: "Short (<15s)" },
      { value: "medium", label: "Medium (15-60s)" },
      { value: "long", label: "Long (>60s)" },
    ],
  };

  return (
    <div className="h-full bg-background">
      {/* Page Header */}
      <div className="border-b px-6 py-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Video className="h-6 w-6" />
          Video AI Insights
        </h1>
        <p className="text-muted-foreground">
          Analyze video creative performance and engagement metrics
        </p>
      </div>

      {/* Filters */}
      <DataTableFilter
        config={filterConfig}
        onGroupByChange={(value) => console.log("Group by:", value)}
        onBreakdownChange={(value) => console.log("Breakdown:", value)}
        onMediaTypeChange={(value) => console.log("Media type:", value)}
      />

      {/* Metric Chips */}
      <MetricChips
        metrics={selectedMetrics}
        onRemove={handleRemoveMetric}
        onAdd={() => console.log("Add metric")}
      />

      {/* Data Table */}
      <div className="p-6">
        {!selectedAdAccount ? (
          <div className="text-center py-8 text-muted-foreground">
            Please select an ad account from the dropdown above to view insights
          </div>
        ) : isLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading video insights...
          </div>
        ) : tableData.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No video insights available. Please sync your ad account data first.
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={tableData}
            />

            {/* Summary Stats */}
            <div className="mt-6 grid grid-cols-4 gap-4">
              <div className="p-4 rounded-lg border">
                <div className="text-sm text-muted-foreground">Total Videos</div>
                <div className="text-2xl font-bold">{tableData.length}</div>
              </div>
              <div className="p-4 rounded-lg border">
                <div className="text-sm text-muted-foreground">Avg Completion Rate</div>
                <div className="text-2xl font-bold">
                  {tableData.length > 0 
                    ? `${((tableData.reduce((sum, item) => sum + (item.video_100_percent_views / item.video_views), 0) / tableData.length) * 100).toFixed(1)}%`
                    : '0%'}
                </div>
              </div>
              <div className="p-4 rounded-lg border">
                <div className="text-sm text-muted-foreground">Total Video Views</div>
                <div className="text-2xl font-bold">
                  {tableData.reduce((sum, item) => sum + item.video_views, 0).toLocaleString()}
                </div>
              </div>
              <div className="p-4 rounded-lg border">
                <div className="text-sm text-muted-foreground">Avg Watch Time</div>
                <div className="text-2xl font-bold">
                  {tableData.length > 0 
                    ? `${(tableData.reduce((sum, item) => sum + item.avg_watch_time, 0) / tableData.length).toFixed(1)}s`
                    : '0s'}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}