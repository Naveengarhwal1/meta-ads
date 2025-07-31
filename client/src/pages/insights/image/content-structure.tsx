import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { DataTableFilter, MetricChips } from "@/components/ui/data-table-filter";
import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ArrowUpDown, FileText } from "lucide-react";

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
  const [selectedMetrics, setSelectedMetrics] = useState([
    { id: "clicks", label: "Clicks" },
    { id: "impressions", label: "Impressions" },
    { id: "ctr", label: "CTR" },
    { id: "cpc", label: "CPC" },
    { id: "conversions", label: "Conversions" },
    { id: "spend", label: "Spend" },
  ]);

  const { data: tableData = [] } = useQuery({
    queryKey: ['/api/insights/image/content-structure'],
    queryFn: async () => {
      // Mock data
      return [
        {
          id: "1",
          structure: "Problem-Solution Format",
          description: "Presents a problem followed by the solution",
          category: "Content Structure",
          clicks: 6543,
          impressions: 189000,
          ctr: 3.46,
          cpc: 0.42,
          conversions: 124,
          spend: 2748.06,
        },
        {
          id: "2",
          structure: "Feature List Layout",
          description: "Bullet points or visual list of key features",
          category: "Content Structure",
          clicks: 4321,
          impressions: 156000,
          ctr: 2.77,
          cpc: 0.38,
          conversions: 89,
          spend: 1641.98,
        },
        {
          id: "3",
          structure: "Testimonial Format",
          description: "Customer quotes and social proof elements",
          category: "Content Structure",
          clicks: 3876,
          impressions: 134000,
          ctr: 2.89,
          cpc: 0.45,
          conversions: 76,
          spend: 1744.20,
        },
      ] as ContentData[];
    }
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
        <DataTable
          columns={columns}
          data={tableData}
          groupBy={["category"]}
        />
      </div>
    </div>
  );
}