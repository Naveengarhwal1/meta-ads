import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { DataTableFilter, MetricChips } from "@/components/ui/data-table-filter";
import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ArrowUpDown, MessageSquare } from "lucide-react";

interface MessageData {
  id: string;
  message: string;
  description: string;
  category: string;
  clicks: number;
  impressions: number;
  ctr: number;
  conversions: number;
  cost_per_conversion: number;
  spend: number;
}

export default function CoreMessage() {
  const [selectedMetrics, setSelectedMetrics] = useState([
    { id: "clicks", label: "Clicks" },
    { id: "impressions", label: "Impressions" },
    { id: "ctr", label: "CTR" },
    { id: "conversions", label: "Conversions" },
    { id: "cost_per_conversion", label: "Cost per Conversion" },
    { id: "spend", label: "Spend" },
  ]);

  const { data: tableData = [] } = useQuery({
    queryKey: ['/api/insights/image/core-message'],
    queryFn: async () => {
      // Mock data
      return [
        {
          id: "1",
          message: "Save Time & Money",
          description: "Focus on efficiency and cost savings as primary value proposition",
          category: "Core Message",
          clicks: 8234,
          impressions: 285000,
          ctr: 2.89,
          conversions: 156,
          cost_per_conversion: 12.45,
          spend: 1942.20,
        },
        {
          id: "2",
          message: "Boost Productivity",
          description: "Emphasizing productivity gains and workflow improvements",
          category: "Core Message",
          clicks: 5621,
          impressions: 198000,
          ctr: 2.84,
          conversions: 98,
          cost_per_conversion: 15.32,
          spend: 1501.36,
        },
      ] as MessageData[];
    }
  });

  const columns: ColumnDef<MessageData>[] = [
    {
      accessorKey: "message",
      header: "Core Message/Value Props",
      cell: ({ row }) => (
        <div>
          <div className="font-medium flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
            {row.original.message}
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
        } else if (metric.id.includes("cost") || metric.id === "spend") {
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
      { value: "message_type", label: "Message Type" },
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
          <MessageSquare className="h-6 w-6" />
          Core Message/Value Props
        </h1>
        <p className="text-muted-foreground">
          Analyze performance by core messaging and value propositions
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
        <DataTable
          columns={columns}
          data={tableData}
          groupBy={["category"]}
        />
      </div>
    </div>
  );
}