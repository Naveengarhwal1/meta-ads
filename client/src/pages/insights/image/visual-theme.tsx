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

  // Mock data for now - will be replaced with real API call
  const { data: tableData = [] } = useQuery({
    queryKey: ['/api/insights/image/visual-theme', selectedAdAccount?.id],
    enabled: !!selectedAdAccount,
    queryFn: async () => {
      // Mock data
      return [
        {
          id: "1",
          name: "Infographic/Process-Flow",
          description: "Visual focus on flows, charts, diagrams illustrating processes or data movement",
          theme: "🎨 Visual Theme & Mood",
          clicks: 3674,
          impressions: 125000,
          ctr: 2.94,
          cpc: 0.45,
          spend: 1653.30,
          conversions: 8,
        },
        {
          id: "2",
          name: "Corporate/Professional",
          description: "Clean, formal and brand-oriented design targeting businesses/accounts",
          theme: "🎨 Visual Theme & Mood",
          clicks: 215,
          impressions: 18500,
          ctr: 1.16,
          cpc: 0.82,
          spend: 176.30,
          conversions: 1,
        },
      ] as CreativeData[];
    }
  });

  const columns: ColumnDef<CreativeData>[] = [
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
        <DataTable
          columns={columns}
          data={tableData}
          groupBy={["theme"]}
        />
      </div>
    </div>
  );
}