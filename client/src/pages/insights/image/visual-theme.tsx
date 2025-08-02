import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { DataTableFilter, MetricChips } from "@/components/ui/data-table-filter";
import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ArrowUpDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAdAccount } from "@/contexts/AdAccountContext";

interface CreativeData {
  id: string;
  name: string;
  creativeName: string;
  imageUrl?: string;
  videoUrl?: string;
  description: string;
  theme: string;
  clicks: number;
  impressions: number;
  ctr: number;
  cpc: number;
  spend: number;
  conversions: number;
}

export default function ImageVisualTheme() {
  const { selectedAdAccount } = useAdAccount();
  const [selectedMetrics, setSelectedMetrics] = useState([
    { id: "clicks", label: "Clicks" },
    { id: "impressions", label: "Impressions" },
    { id: "ctr", label: "CTR" },
    { id: "cpc", label: "CPC" },
    { id: "spend", label: "Spend" },
    { id: "conversions", label: "Conversions" },
  ]);

  const { data: tableData = [], isLoading } = useQuery<CreativeData[]>({
    queryKey: ['/api/insights/image/visual-theme', selectedAdAccount?.id],
    enabled: !!selectedAdAccount,
    queryFn: async () => {
      const response = await fetch(`/api/insights/image/visual-theme?adAccountId=${selectedAdAccount?.id}`);
      if (!response.ok) throw new Error('Failed to fetch visual theme insights');
      return response.json();
    }
  });

  const columns: ColumnDef<CreativeData>[] = [
    {
      accessorKey: "creativeName",
      header: "Ad Creative",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          {row.original.imageUrl && (
            <img 
              src={row.original.imageUrl} 
              alt={row.original.creativeName}
              className="w-16 h-16 object-cover rounded border"
            />
          )}
          <div>
            <div className="font-medium text-sm">{row.original.creativeName}</div>
            <div className="text-xs text-muted-foreground">ID: {row.original.id}</div>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "name",
      header: "Visual Theme & Mood",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.name}</div>
          <div className="text-sm text-muted-foreground max-w-md">
            {row.original.description}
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
      { value: "visual_theme", label: "Visual Theme" },
      { value: "campaign", label: "Campaign" },
      { value: "ad_set", label: "Ad Set" },
    ],
    breakdownBy: [
      { value: "none", label: "None" },
      { value: "age", label: "Age" },
      { value: "gender", label: "Gender" },
      { value: "platform", label: "Platform" },
    ],
    mediaType: [
      { value: "all", label: "All" },
      { value: "image", label: "Image" },
      { value: "video", label: "Video" },
      { value: "carousel", label: "Carousel" },
    ],
  };

  return (
    <div className="h-full bg-background">
      {/* Page Header */}
      <div className="border-b px-6 py-4">
        <h1 className="text-2xl font-bold">Visual Theme & Mood</h1>
        <p className="text-muted-foreground">
          Analyze creative performance by visual themes and mood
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
            Loading visual theme insights...
          </div>
        ) : tableData.length === 0 ? (
          <div className="text-center py-8 space-y-4">
            <p className="text-muted-foreground">
              No visual theme insights available. Please sync your ad account data first.
            </p>
            <Button
              variant="outline"
              onClick={async () => {
                console.log('=== DEBUG CHECK ===');
                try {
                  // Check debug endpoint
                  const debugResponse = await fetch(`/api/debug/ai-insights/${selectedAdAccount.id}`, {
                    credentials: 'include'
                  });
                  const debugData = await debugResponse.json();
                  console.log('Debug data:', debugData);
                  
                  // Check visual theme endpoint
                  const themeResponse = await fetch(`/api/insights/image/visual-theme?adAccountId=${selectedAdAccount.id}`, {
                    credentials: 'include'
                  });
                  const themeData = await themeResponse.json();
                  console.log('Visual theme data:', themeData);
                  
                  alert(`Debug Check Complete!\n\nCreatives: ${debugData.creativesCount}\nAI Insights: ${debugData.totalInsights}\nInsight Types: ${debugData.insightTypes?.join(', ') || 'None'}\n\nCheck browser console for details.`);
                } catch (error) {
                  console.error('Debug check failed:', error);
                  alert('Debug check failed. Check browser console for details.');
                }
              }}
            >
              Debug Check
            </Button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={tableData}
            groupBy={["theme"]}
          />
        )}
      </div>
    </div>
  );
}