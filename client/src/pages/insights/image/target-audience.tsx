import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { DataTableFilter, MetricChips } from "@/components/ui/data-table-filter";
import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ArrowUpDown, Users } from "lucide-react";

interface AudienceData {
  id: string;
  audience: string;
  description: string;
  category: string;
  clicks: number;
  impressions: number;
  ctr: number;
  conversions: number;
  conversion_rate: number;
  spend: number;
}

export default function PrimaryTargetAudience() {
  const [selectedMetrics, setSelectedMetrics] = useState([
    { id: "clicks", label: "Clicks" },
    { id: "impressions", label: "Impressions" },
    { id: "ctr", label: "CTR" },
    { id: "conversions", label: "Conversions" },
    { id: "conversion_rate", label: "Conversion Rate" },
    { id: "spend", label: "Spend" },
  ]);

  const { data: tableData = [] } = useQuery({
    queryKey: ['/api/insights/image/target-audience'],
    queryFn: async () => {
      // Mock data
      return [
        {
          id: "1",
          audience: "Small Business Owners",
          description: "Entrepreneurs and SMB decision makers",
          category: "Primary Target Audience",
          clicks: 8765,
          impressions: 234000,
          ctr: 3.75,
          conversions: 234,
          conversion_rate: 2.67,
          spend: 3456.78,
        },
        {
          id: "2",
          audience: "Marketing Professionals",
          description: "Digital marketers and growth managers",
          category: "Primary Target Audience",
          clicks: 6543,
          impressions: 198000,
          ctr: 3.31,
          conversions: 187,
          conversion_rate: 2.86,
          spend: 2987.65,
        },
        {
          id: "3",
          audience: "Enterprise Teams",
          description: "Large company stakeholders and teams",
          category: "Primary Target Audience",
          clicks: 4321,
          impressions: 156000,
          ctr: 2.77,
          conversions: 98,
          conversion_rate: 2.27,
          spend: 2134.56,
        },
      ] as AudienceData[];
    }
  });

  const columns: ColumnDef<AudienceData>[] = [
    {
      accessorKey: "audience",
      header: "Primary Target Audience",
      cell: ({ row }) => (
        <div>
          <div className="font-medium flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            {row.original.audience}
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
        if (metric.id === "ctr" || metric.id === "conversion_rate") {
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
      { value: "audience_segment", label: "Audience Segment" },
      { value: "campaign", label: "Campaign" },
      { value: "creative", label: "Creative" },
    ],
    breakdownBy: [
      { value: "none", label: "None" },
      { value: "age", label: "Age" },
      { value: "gender", label: "Gender" },
      { value: "location", label: "Location" },
      { value: "device", label: "Device" },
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
          <Users className="h-6 w-6" />
          Primary Target Audience
        </h1>
        <p className="text-muted-foreground">
          Analyze performance by target audience segments and personas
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