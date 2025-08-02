import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, X, Plus } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface FilterOption {
  value: string;
  label: string;
}

interface FilterConfig {
  groupBy?: FilterOption[];
  breakdownBy?: FilterOption[];
  mediaType?: FilterOption[];
  visualTheme?: FilterOption[];
  campaigns?: FilterOption[];
  adSets?: FilterOption[];
  customFilters?: {
    label: string;
    options: FilterOption[];
  }[];
}

interface FilterBarProps {
  config: FilterConfig;
  onGroupByChange?: (value: string) => void;
  onBreakdownChange?: (value: string) => void;
  onMediaTypeChange?: (value: string) => void;
  onVisualThemeChange?: (value: string) => void;
  onCampaignChange?: (value: string) => void;
  onAdSetChange?: (value: string) => void;
  onDateRangeChange?: (start: Date | undefined, end: Date | undefined) => void;
  onAddFilter?: () => void;
}

export function DataTableFilter({
  config,
  onGroupByChange,
  onBreakdownChange,
  onMediaTypeChange,
  onVisualThemeChange,
  onCampaignChange,
  onAdSetChange,
  onDateRangeChange,
  onAddFilter,
}: FilterBarProps) {
  const [dateRange, setDateRange] = useState<{
    from: Date | undefined;
    to: Date | undefined;
  }>({
    from: undefined,
    to: undefined,
  });



  return (
    <div className="flex flex-wrap items-center gap-2 p-4 border-b">
      {/* Group By */}
      {config.groupBy && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Group by</span>
          <Select onValueChange={onGroupByChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select grouping" />
            </SelectTrigger>
            <SelectContent>
              {config.groupBy.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Breakdown By */}
      {config.breakdownBy && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Breakdown by</span>
          <Select onValueChange={onBreakdownChange}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="None" />
            </SelectTrigger>
            <SelectContent>
              {config.breakdownBy.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Media Type */}
      {config.mediaType && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Media Type</span>
          <Select onValueChange={onMediaTypeChange}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              {config.mediaType.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Visual Theme */}
      {config.visualTheme && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Theme</span>
          <Select onValueChange={onVisualThemeChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Themes" />
            </SelectTrigger>
            <SelectContent>
              {config.visualTheme.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Campaign */}
      {config.campaigns && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Campaign</span>
          <Select onValueChange={onCampaignChange}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="All Campaigns" />
            </SelectTrigger>
            <SelectContent>
              {config.campaigns.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Ad Set */}
      {config.adSets && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Ad Set</span>
          <Select onValueChange={onAdSetChange}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="All Ad Sets" />
            </SelectTrigger>
            <SelectContent>
              {config.adSets.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Date Range */}
      <div className="flex items-center gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "justify-start text-left font-normal",
                !dateRange.from && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateRange.from ? (
                dateRange.to ? (
                  <>
                    {format(dateRange.from, "MMM d, yyyy")} -{" "}
                    {format(dateRange.to, "MMM d, yyyy")}
                  </>
                ) : (
                  format(dateRange.from, "MMM d, yyyy")
                )
              ) : (
                <span>Pick a date range</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={dateRange}
              onSelect={(range) => {
                if (range) {
                  setDateRange({ from: range.from, to: range.to || range.from });
                  if (onDateRangeChange) {
                    onDateRangeChange(range.from, range.to || range.from);
                  }
                } else {
                  setDateRange({ from: undefined, to: undefined });
                  if (onDateRangeChange) {
                    onDateRangeChange(undefined, undefined);
                  }
                }
              }}
              numberOfMonths={2}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Add Filter Button */}
      {onAddFilter && (
        <Button variant="outline" size="sm" onClick={onAddFilter}>
          <Plus className="h-4 w-4 mr-1" />
          Add Filter
        </Button>
      )}
    </div>
  );
}

interface MetricChip {
  id: string;
  label: string;
}

interface MetricChipsProps {
  metrics: MetricChip[];
  onRemove?: (metricId: string) => void;
  onAdd?: () => void;
}

export function MetricChips({ metrics, onRemove, onAdd }: MetricChipsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 p-4 border-b">
      {metrics.map((metric) => (
        <Badge
          key={metric.id}
          variant="secondary"
          className="pl-3 pr-1 py-1 flex items-center gap-1"
        >
          {metric.label}
          {onRemove && (
            <button
              onClick={() => onRemove(metric.id)}
              className="ml-1 rounded-full p-0.5 hover:bg-muted-foreground/20"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </Badge>
      ))}
      {onAdd && (
        <Button variant="ghost" size="sm" onClick={onAdd}>
          <Plus className="h-4 w-4 mr-1" />
          Add Metric
        </Button>
      )}
    </div>
  );
}