import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { DataTableFilter, MetricChips } from "@/components/ui/data-table-filter";
import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ArrowUpDown, Target } from "lucide-react";

interface ElementData {
  id: string;
  element: string;
  description: string;
  category: string;
  clicks: number;
  impressions: number;
  ctr: number;
  engagement_rate: number;
  video_views?: number;
  spend: number;
}

export default function KeyVisualElements() {
  const [selectedMetrics, setSelectedMetrics] = useState([
    { id: "clicks", label: "Clicks" },
    { id: "impressions", label: "Impressions" },
    { id: "ctr", label: "CTR" },
    { id: "engagement_rate", label: "Engagement Rate" },
    { id: "video_views", label: "Video Views" },
    { id: "spend", label: "Spend" },
  ]);

  const { data: tableData = [] } = useQuery({
    queryKey: ['/api/insights/image/key-elements'],
    queryFn: async () => {
      // Mock data
      return [
        {
          id: "1",
          element: "Call-to-Action Button",
          description: "Prominent CTA buttons with contrasting colors",
          category: "Key Visual Elements",
          clicks: 12543,
          impressions: 345000,
          ctr: 3.64,
          engagement_rate: 4.2,
          video_views: 0,
          spend: 2834.50,
        },
        {
          id: "2",
          element: "Human Faces",
          description: "Close-up shots of people using the product",
          category: "Key Visual Elements",
          clicks: 9876,
          impressions: 298000,
          ctr: 3.31,
          engagement_rate: 3.8,
          video_views: 0,
          spend: 2156.30,
        },
        {
          id: "3",
          element: "Product Screenshots",
          description: "Direct UI screenshots showing key features",
          category: "Key Visual Elements",
          clicks: 7234,
          impressions: 256000,
          ctr: 2.83,
          engagement_rate: 3.1,
          video_views: 0,
          spend: 1987.45,
        },
      ] as ElementData[];
    }
  });

  const columns: ColumnDef<ElementData>[] = [
    {
      accessorKey: "element",
      header: "Key Visual Elements",
      cell: ({ row }) => (
        <div>
          <div className="font-medium flex items-center gap-2">
            <Target className="h-4 w-4 text-muted-foreground" />
            {row.original.element}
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
        if (metric.id === "ctr" || metric.id === "engagement_rate") {
          return `${value}%`;
        } else if (metric.id === "spend") {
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
      { value: "element_type", label: "Element Type" },
      { value: "campaign", label: "Campaign" },
      { value: "creative", label: "Creative" },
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
          <Target className="h-6 w-6" />
          Key Visual Elements
        </h1>
        <p className="text-muted-foreground">
          Analyze performance by visual elements and design components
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