import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/data-table";
import { DataTableFilter, MetricChips } from "@/components/ui/data-table-filter";
import { Button } from "@/components/ui/button";
import { ArrowUpDown, Eye, Plus, X } from "lucide-react";
import { useAdAccount } from "@/contexts/AdAccountContext";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Lightbox } from "@/components/ui/lightbox";

interface CreativeData {
  id: string;
  name: string;
  creativeName: string;
  imageUrl?: string;
  videoUrl?: string;
  description: string;
  structure: string;
  clicks: number;
  impressions: number;
  ctr: number;
  cpc: number;
  cpm?: number;
  spend: number;
  conversions: number;
  conversionRate?: number;
  date?: string;
  createdTime?: string;
}

// Format numbers with commas
function formatNumber(num: number | undefined | null): string {
  if (num === undefined || num === null || isNaN(num)) {
    return '0';
  }
  return num.toLocaleString('en-US');
}

// Format currency
function formatCurrency(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '$0.00';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Format percentage
function formatPercentage(value: number | undefined | null): string {
  if (value === undefined || value === null || isNaN(value)) {
    return '0.00%';
  }
  return `${value.toFixed(2)}%`;
}

interface Metric {
  id: string;
  label: string;
  type?: string;
  category?: string;
}

export default function ContentStructureEnhanced() {
  const { selectedAdAccount } = useAdAccount();
  const [selectedMetrics, setSelectedMetrics] = useState<Metric[]>([
    { id: "clicks", label: "Clicks" },
    { id: "impressions", label: "Impressions" },
    { id: "ctr", label: "CTR" },
    { id: "cpc", label: "CPC" },
    { id: "spend", label: "Spend" },
    { id: "conversions", label: "Conversions" },
  ]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState({ src: "", alt: "" });
  const [addMetricOpen, setAddMetricOpen] = useState(false);
  
  // Filter states
  const [filters, setFilters] = useState({
    groupBy: "",
    breakdown: "none",
    mediaType: "all",
    contentStructure: "all",
    campaign: "all",
    adSet: "all",
    dateFrom: undefined as Date | undefined,
    dateTo: undefined as Date | undefined,
  });

  // Fetch available metrics from API
  const { data: allMetrics = [] } = useQuery<Metric[]>({
    queryKey: ['/api/available-metrics', selectedAdAccount?.id],
    queryFn: async () => {
      if (!selectedAdAccount?.id) return [];
      const response = await fetch(`/api/available-metrics/${selectedAdAccount.id}`);
      if (!response.ok) throw new Error('Failed to fetch available metrics');
      return response.json();
    },
    enabled: !!selectedAdAccount?.id
  });

  // Fetch filter options from API
  const { data: filterOptions } = useQuery({
    queryKey: ['/api/filter-options/content-structure', selectedAdAccount?.id],
    queryFn: async () => {
      if (!selectedAdAccount?.id) return null;
      const response = await fetch(`/api/filter-options/content-structure/${selectedAdAccount.id}`);
      if (!response.ok) throw new Error('Failed to fetch filter options');
      return response.json();
    },
    enabled: !!selectedAdAccount?.id
  });

  // Build query params from filters
  const buildQueryParams = () => {
    const params = new URLSearchParams();
    params.append('adAccountId', selectedAdAccount?.id || '');
    
    if (filters.contentStructure && filters.contentStructure !== 'all') {
      params.append('contentStructure', filters.contentStructure);
    }
    if (filters.campaign && filters.campaign !== 'all') {
      params.append('campaign', filters.campaign);
    }
    if (filters.adSet && filters.adSet !== 'all') {
      params.append('adSet', filters.adSet);
    }
    if (filters.mediaType && filters.mediaType !== 'all') {
      params.append('mediaType', filters.mediaType);
    }
    if (filters.dateFrom) {
      params.append('dateFrom', filters.dateFrom.toISOString());
    }
    if (filters.dateTo) {
      params.append('dateTo', filters.dateTo.toISOString());
    }
    
    return params.toString();
  };

  const { data: tableData = [], isLoading } = useQuery<CreativeData[]>({
    queryKey: ['/api/insights/image/content-structure', selectedAdAccount?.id, filters],
    enabled: !!selectedAdAccount,
    queryFn: async () => {
      const response = await fetch(`/api/insights/image/content-structure?${buildQueryParams()}`);
      if (!response.ok) throw new Error('Failed to fetch content structure insights');
      const data = await response.json();
      
      // Add calculated fields
      return data.map((item: CreativeData) => ({
        ...item,
        cpm: item.spend / (item.impressions / 1000) || 0,
        conversionRate: (item.conversions / item.clicks) * 100 || 0,
        date: new Date().toISOString().split('T')[0],
      }));
    }
  });

  const columns: ColumnDef<CreativeData>[] = [
    {
      accessorKey: "creativeName",
      header: "Creative Name",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          {row.original.imageUrl && (
            <div className="relative group w-16 h-16 flex-shrink-0">
              <img 
                src={row.original.imageUrl} 
                alt={`Thumbnail for ${row.original.creativeName}`}
                className="w-full h-full object-cover rounded border cursor-pointer transition-opacity group-hover:opacity-80"
                onClick={() => {
                  setLightboxImage({ 
                    src: row.original.imageUrl || "", 
                    alt: `Full size creative for ${row.original.creativeName}` 
                  });
                  setLightboxOpen(true);
                }}
              />
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity rounded flex items-center justify-center">
                <Eye className="w-4 h-4 text-white" />
              </div>
            </div>
          )}
          <div>
            <div className="font-medium">{row.original.creativeName}</div>
            <div className="text-sm text-muted-foreground">
              ID: {row.original.id}
            </div>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "date",
      header: "Date Created",
      cell: ({ row }) => {
        const date = row.original.createdTime || row.original.date;
        if (!date) return '-';
        return new Date(date).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });
      },
    },
    {
      accessorKey: "name",
      header: "Content Structure",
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
            className="h-auto p-0 font-semibold"
          >
            {metric.label}
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }: any) => {
        const value = row.getValue(metric.id);
        if (metric.id === "ctr") {
          return formatPercentage(value);
        } else if (metric.id === "cpc" || metric.id === "spend") {
          return formatCurrency(value);
        } else if (metric.id === "cpm" || metric.id === "costPerConversion") {
          return formatCurrency(value);
        } else if (metric.id === "conversionRate") {
          return formatPercentage(value);
        } else if (metric.id === "frequency" || metric.id === "roas") {
          return value !== undefined && value !== null ? value.toFixed(2) : '0.00';
        } else if (metric.id === "impressions" || metric.id === "clicks" || metric.id === "conversions" || metric.id === "reach") {
          return formatNumber(value);
        }
        return value;
      },
    })),
  ];

  const handleRemoveMetric = (metricId: string) => {
    setSelectedMetrics(prev => prev.filter(m => m.id !== metricId));
  };

  const filterConfig = {
    groupBy: [
      { value: "content_structure", label: "Content Structure" },
      { value: "campaign", label: "Campaign" },
      { value: "ad_set", label: "Ad Set" },
    ],
    breakdownBy: filterOptions?.breakdowns || [
      { value: "none", label: "None" },
      { value: "age", label: "Age" },
      { value: "gender", label: "Gender" },
      { value: "platform", label: "Platform" },
    ],
    mediaType: [
      { value: "all", label: "All" },
      ...(filterOptions?.mediaTypes || [])
    ],
    contentStructure: [
      { value: "all", label: "All Structures" },
      ...(filterOptions?.contentStructures || [])
    ],
    campaigns: [
      { value: "all", label: "All Campaigns" },
      ...(filterOptions?.campaigns || [])
    ],
    adSets: [
      { value: "all", label: "All Ad Sets" },
      ...(filterOptions?.adSets || [])
    ],
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Content Structure Analysis</h1>
        <p className="text-muted-foreground">
          Analyze creative performance by content structure and layout
        </p>
      </div>

      {/* Filters */}
      <DataTableFilter
        config={filterConfig}
        onGroupByChange={(value) => setFilters(prev => ({ ...prev, groupBy: value }))}
        onBreakdownChange={(value) => setFilters(prev => ({ ...prev, breakdown: value }))}
        onMediaTypeChange={(value) => setFilters(prev => ({ ...prev, mediaType: value }))}
        onVisualThemeChange={(value) => setFilters(prev => ({ ...prev, contentStructure: value }))}
        onCampaignChange={(value) => setFilters(prev => ({ ...prev, campaign: value }))}
        onAdSetChange={(value) => setFilters(prev => ({ ...prev, adSet: value }))}
        onDateRangeChange={(start, end) => setFilters(prev => ({ ...prev, dateFrom: start, dateTo: end }))}
      />

      {/* Metric Chips */}
      <MetricChips
        metrics={selectedMetrics}
        onRemove={handleRemoveMetric}
        onAdd={() => setAddMetricOpen(true)}
      />

      {/* Data Table */}
      <DataTable 
        columns={columns} 
        data={tableData} 
      />

      {/* Add Metric Dialog */}
      <Dialog open={addMetricOpen} onOpenChange={setAddMetricOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Metrics</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="text-sm text-muted-foreground">
              Select metrics to display in the table
            </div>
            <div className="grid grid-cols-2 gap-3">
              {allMetrics
                .filter(metric => !selectedMetrics.some(m => m.id === metric.id))
                .map(metric => (
                  <div key={metric.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={metric.id}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedMetrics(prev => [...prev, metric]);
                        }
                      }}
                    />
                    <Label
                      htmlFor={metric.id}
                      className="text-sm font-normal cursor-pointer"
                    >
                      {metric.label}
                    </Label>
                  </div>
                ))}
            </div>
            <div className="flex justify-end">
              <Button onClick={() => setAddMetricOpen(false)}>Done</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Lightbox */}
      <Lightbox
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        src={lightboxImage.src}
        alt={lightboxImage.alt}
      />
    </div>
  );
}