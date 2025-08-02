import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getSortedRowModel,
  SortingState,
  getFilteredRowModel,
  ColumnFiltersState,
  RowSelectionState,
} from "@tanstack/react-table";
import { ArrowUpDown, ArrowUp, ArrowDown, Calendar, Filter, Search, Image as ImageIcon, Eye, Copy, Pause, Play, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAdAccount } from "@/contexts/AdAccountContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Lightbox } from "@/components/ui/lightbox";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
  cpm?: number;
  spend: number;
  conversions: number;
  conversionRate?: number;
  date?: string;
  status?: 'active' | 'paused';
}

// Extract theme keywords from theme string
function extractThemeKeywords(theme: string): string[] {
  return theme.split(/[,\s]+/).filter(word => 
    word.length > 3 && !['and', 'the', 'with'].includes(word.toLowerCase())
  );
}

// Format numbers with commas
function formatNumber(num: number): string {
  return num.toLocaleString('en-US');
}

// Format currency
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Format percentage
function formatPercentage(value: number): string {
  return `${value.toFixed(2)}%`;
}

export default function ImageVisualThemeRefactored() {
  const { selectedAdAccount } = useAdAccount();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [globalFilter, setGlobalFilter] = useState("");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState({ src: "", alt: "" });
  
  // Filter states
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });
  const [selectedThemes, setSelectedThemes] = useState<string[]>([]);
  const [ctrThreshold, setCtrThreshold] = useState<number[]>([0]);
  const [showOptionalColumns, setShowOptionalColumns] = useState({
    cpm: true,
    conversionRate: true,
    date: true,
  });

  const { data: tableData = [], isLoading } = useQuery<CreativeData[]>({
    queryKey: ['/api/insights/image/visual-theme', selectedAdAccount?.id],
    enabled: !!selectedAdAccount,
    queryFn: async () => {
      const response = await fetch(`/api/insights/image/visual-theme?adAccountId=${selectedAdAccount?.id}`);
      if (!response.ok) throw new Error('Failed to fetch visual theme insights');
      const data = await response.json();
      
      // Add mock data for missing fields
      return data.map((item: CreativeData) => ({
        ...item,
        cpm: item.spend / (item.impressions / 1000) || 0,
        conversionRate: (item.conversions / item.clicks) * 100 || 0,
        date: new Date().toISOString().split('T')[0],
        status: Math.random() > 0.5 ? 'active' : 'paused',
      }));
    }
  });

  // Extract unique themes from data
  const uniqueThemes = useMemo(() => {
    const themes = new Set<string>();
    tableData.forEach(item => {
      extractThemeKeywords(item.theme).forEach(keyword => themes.add(keyword));
    });
    return Array.from(themes);
  }, [tableData]);

  // Filter data based on all filters
  const filteredData = useMemo(() => {
    let filtered = [...tableData];

    // Global search filter
    if (globalFilter) {
      filtered = filtered.filter(item =>
        item.creativeName.toLowerCase().includes(globalFilter.toLowerCase()) ||
        item.theme.toLowerCase().includes(globalFilter.toLowerCase()) ||
        item.description.toLowerCase().includes(globalFilter.toLowerCase())
      );
    }

    // Theme filter
    if (selectedThemes.length > 0) {
      filtered = filtered.filter(item => {
        const itemThemes = extractThemeKeywords(item.theme);
        return selectedThemes.some(theme => itemThemes.includes(theme));
      });
    }

    // CTR threshold filter
    filtered = filtered.filter(item => item.ctr >= ctrThreshold[0]);

    // Date range filter
    if (dateRange.from || dateRange.to) {
      filtered = filtered.filter(item => {
        if (!item.date) return false;
        const itemDate = new Date(item.date);
        if (dateRange.from && itemDate < dateRange.from) return false;
        if (dateRange.to && itemDate > dateRange.to) return false;
        return true;
      });
    }

    return filtered;
  }, [tableData, globalFilter, selectedThemes, ctrThreshold, dateRange]);

  const columns: ColumnDef<CreativeData>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "creativeName",
      header: "Creative Name",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          {row.original.imageUrl && (
            <div className="relative group">
              <img 
                src={row.original.imageUrl} 
                alt={`Creative thumbnail for ${row.original.creativeName}`}
                className="w-16 h-16 object-cover rounded border cursor-pointer transition-transform group-hover:scale-105"
                onClick={() => {
                  setLightboxImage({ 
                    src: row.original.imageUrl || "", 
                    alt: `Full size creative for ${row.original.creativeName}` 
                  });
                  setLightboxOpen(true);
                }}
              />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded flex items-center justify-center">
                <Eye className="w-6 h-6 text-white" />
              </div>
            </div>
          )}
          <div>
            <div className="font-medium text-sm">{row.original.creativeName}</div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="text-xs text-muted-foreground cursor-help">ID: {row.original.id.slice(0, 8)}...</div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Full ID: {row.original.id}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      ),
    },
    ...(showOptionalColumns.date ? [{
      accessorKey: "date",
      header: "Date",
      cell: ({ row }: any) => {
        const date = row.getValue("date");
        return date ? format(new Date(date), "MMM dd, yyyy") : "-";
      },
    }] : []),
    {
      accessorKey: "theme",
      header: "Visual Theme",
      cell: ({ row }) => {
        const keywords = extractThemeKeywords(row.original.theme);
        return (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex flex-wrap gap-1 max-w-xs cursor-help">
                  {keywords.map((keyword, index) => (
                    <Badge 
                      key={index} 
                      variant="secondary" 
                      className="text-xs"
                    >
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-sm">
                <p className="font-semibold mb-1">Full Theme Description:</p>
                <p>{row.original.description}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      },
    },
    {
      accessorKey: "impressions",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-semibold"
        >
          Impressions
          {column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
          )}
        </Button>
      ),
      cell: ({ row }) => formatNumber(row.getValue("impressions")),
    },
    {
      accessorKey: "clicks",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-semibold"
        >
          Clicks
          {column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
          )}
        </Button>
      ),
      cell: ({ row }) => formatNumber(row.getValue("clicks")),
    },
    {
      accessorKey: "ctr",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-semibold"
        >
          CTR
          {column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
          )}
        </Button>
      ),
      cell: ({ row }) => formatPercentage(row.getValue("ctr")),
    },
    {
      accessorKey: "spend",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-semibold"
        >
          Spend
          {column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
          )}
        </Button>
      ),
      cell: ({ row }) => formatCurrency(row.getValue("spend")),
    },
    {
      accessorKey: "cpc",
      header: "CPC",
      cell: ({ row }) => formatCurrency(row.getValue("cpc")),
    },
    ...(showOptionalColumns.cpm ? [{
      accessorKey: "cpm",
      header: "CPM",
      cell: ({ row }: any) => formatCurrency(row.getValue("cpm")),
    }] : []),
    {
      accessorKey: "conversions",
      header: "Conversions",
      cell: ({ row }) => formatNumber(row.getValue("conversions")),
    },
    ...(showOptionalColumns.conversionRate ? [{
      accessorKey: "conversionRate",
      header: "Conv. Rate",
      cell: ({ row }: any) => formatPercentage(row.getValue("conversionRate")),
    }] : []),
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const status = row.original.status;
        return (
          <div className="flex items-center gap-1">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => console.log("Toggle status for", row.original.id)}
                  >
                    {status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{status === 'active' ? 'Pause' : 'Resume'} Creative</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => console.log("Duplicate", row.original.id)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Duplicate Creative</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      rowSelection,
    },
  });

  const selectedRowsCount = Object.keys(rowSelection).length;

  return (
    <div className="h-full bg-background">
      {/* Page Header */}
      <div className="border-b px-6 py-4">
        <h1 className="text-2xl font-bold">Visual Theme & Mood Analysis</h1>
        <p className="text-muted-foreground">
          Analyze creative performance by visual themes and mood
        </p>
      </div>

      {/* Filters Section */}
      <Card className="m-6 p-4">
        <div className="space-y-4">
          {/* Search and Date Range */}
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[300px]">
              <Label htmlFor="search" className="sr-only">Search creatives</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  id="search"
                  placeholder="Search by creative name, theme, or description..."
                  value={globalFilter}
                  onChange={(e) => setGlobalFilter(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="min-w-[240px] justify-start">
                  <Calendar className="mr-2 h-4 w-4" />
                  {dateRange.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "LLL dd, y")} - {format(dateRange.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(dateRange.from, "LLL dd, y")
                    )
                  ) : (
                    "Pick a date range"
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange.from}
                  selected={dateRange}
                  onSelect={(range: any) => setDateRange(range || { from: undefined, to: undefined })}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Theme Filter and CTR Threshold */}
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[300px]">
              <Label>Visual Theme Tags</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between">
                    {selectedThemes.length > 0 
                      ? `${selectedThemes.length} themes selected`
                      : "Select themes"
                    }
                    <Filter className="ml-2 h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px]">
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Select Themes</h4>
                    <div className="space-y-2 max-h-[200px] overflow-y-auto">
                      {uniqueThemes.map((theme) => (
                        <div key={theme} className="flex items-center space-x-2">
                          <Checkbox
                            id={theme}
                            checked={selectedThemes.includes(theme)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedThemes([...selectedThemes, theme]);
                              } else {
                                setSelectedThemes(selectedThemes.filter(t => t !== theme));
                              }
                            }}
                          />
                          <Label
                            htmlFor={theme}
                            className="text-sm font-normal cursor-pointer"
                          >
                            {theme}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex-1 min-w-[300px]">
              <Label htmlFor="ctr-threshold">CTR Threshold: {formatPercentage(ctrThreshold[0])}</Label>
              <Slider
                id="ctr-threshold"
                min={0}
                max={10}
                step={0.1}
                value={ctrThreshold}
                onValueChange={setCtrThreshold}
                className="mt-2"
              />
            </div>

            <div className="flex items-end">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="icon">
                    <ImageIcon className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent>
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Optional Columns</h4>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="show-date"
                          checked={showOptionalColumns.date}
                          onCheckedChange={(checked) =>
                            setShowOptionalColumns(prev => ({ ...prev, date: !!checked }))
                          }
                        />
                        <Label htmlFor="show-date">Date</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="show-cpm"
                          checked={showOptionalColumns.cpm}
                          onCheckedChange={(checked) =>
                            setShowOptionalColumns(prev => ({ ...prev, cpm: !!checked }))
                          }
                        />
                        <Label htmlFor="show-cpm">CPM</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="show-conversion-rate"
                          checked={showOptionalColumns.conversionRate}
                          onCheckedChange={(checked) =>
                            setShowOptionalColumns(prev => ({ ...prev, conversionRate: !!checked }))
                          }
                        />
                        <Label htmlFor="show-conversion-rate">Conversion Rate</Label>
                      </div>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>
      </Card>

      {/* Bulk Actions */}
      {selectedRowsCount > 0 && (
        <Card className="mx-6 mb-4 p-4 bg-muted/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">{selectedRowsCount} creatives selected</span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => console.log("Compare selected")}>
                Compare Selected
              </Button>
              <Button variant="outline" size="sm" onClick={() => console.log("Pause selected")}>
                Pause Selected
              </Button>
              <Button variant="outline" size="sm" onClick={() => console.log("Duplicate selected")}>
                Duplicate Selected
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Data Table */}
      <Card className="mx-6 mb-6">
        {!selectedAdAccount ? (
          <div className="text-center py-8 text-muted-foreground">
            Please select an ad account from the dropdown above to view insights
          </div>
        ) : isLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading visual theme insights...
          </div>
        ) : filteredData.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No creatives match your filters. Try adjusting your search criteria.
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id} className="font-semibold">
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                      className={cn(
                        "hover:bg-muted/50",
                        row.getIsSelected() && "bg-muted"
                      )}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center"
                    >
                      No results.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Lightbox */}
      <Lightbox
        src={lightboxImage.src}
        alt={lightboxImage.alt}
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
      />
    </div>
  );
}