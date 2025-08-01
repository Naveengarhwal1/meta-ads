import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { DataTableFilter, MetricChips } from "@/components/ui/data-table-filter";
import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ArrowUpDown, FileText } from "lucide-react";
import { useAdAccount } from "@/contexts/AdAccountContext";

interface ContentData {
  id: string;
  structure: string;
  description: string;
  category: string;
  clicks: number;
  impressions: number;
  ctr: number;
  cpc: number;
  conversions: number;
  spend: number;
}

export default function ContentStructure() {
  const { selectedAdAccount } = useAdAccount();
  const [selectedMetrics, setSelectedMetrics] = useState([
    { id: "clicks", label: "Clicks" },
    { id: "impressions", label: "Impressions" },
    { id: "ctr", label: "CTR" },
    { id: "cpc", label: "CPC" },
    { id: "conversions", label: "Conversions" },
    { id: "spend", label: "Spend" },
  ]);

  const { data: tableData = [], isLoading } = useQuery<ContentData[]>({
    queryKey: ['/api/insights/image/content-structure', selectedAdAccount?.id],
    enabled: !!selectedAdAccount,
  });

  const columns: ColumnDef<ContentData>[] = [
    {
      accessorKey: "structure",
      header: "Content Structure",
      cell: ({ row }) => (
        <div>
          <div className="font-medium flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            {row.original.structure}
          </div>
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
      { value: "structure_type", label: "Structure Type" },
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
      <div className="border-b px-6 py-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FileText className="h-6 w-6" />
          Content Structure
        </h1>
        <p className="text-muted-foreground">
          Analyze performance by content structure and layout patterns
        </p>
      </div>

      <DataTableFilter
        config={filterConfig}
        onGroupByChange={(value) => console.log("Group by:", value)}
        onBreakdownChange={(value) => console.log("Breakdown:", value)}
        onMediaTypeChange={(value) => console.log("Media type:", value)}
      />

      <MetricChips
        metrics={selectedMetrics}
        onRemove={handleRemoveMetric}
        onAdd={() => console.log("Add metric")}
      />

      <div className="p-6">
        {!selectedAdAccount ? (
          <div className="text-center py-8 text-muted-foreground">
            Please select an ad account from the dropdown above to view insights
          </div>
        ) : isLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading content structure insights...
          </div>
        ) : tableData.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No content structure insights available. Please sync your ad account data first.
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={tableData}
            groupBy={["category"]}
          />
        )}
      </div>
    </div>
  );
}