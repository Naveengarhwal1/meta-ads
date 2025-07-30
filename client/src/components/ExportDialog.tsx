import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Download, Share, Calendar, FileText, Database } from "lucide-react";

const exportSchema = z.object({
  format: z.enum(['csv', 'json', 'excel']),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  groupBy: z.enum(['campaign', 'adset', 'ad', 'date']).optional(),
});

type ExportForm = z.infer<typeof exportSchema>;

interface ExportDialogProps {
  adAccountId: string;
  availableMetrics: Array<{
    id: string;
    label: string;
    category: string;
    type: string;
  }>;
  children: React.ReactNode;
}

export default function ExportDialog({ 
  adAccountId, 
  availableMetrics, 
  children 
}: ExportDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([
    'impressions', 'clicks', 'spend', 'ctr', 'conversions'
  ]);
  const { toast } = useToast();

  const form = useForm<ExportForm>({
    resolver: zodResolver(exportSchema),
    defaultValues: {
      format: 'csv',
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days ago
      endDate: new Date().toISOString().split('T')[0], // today
      groupBy: 'campaign',
    },
  });

  // Export mutation
  const exportMutation = useMutation({
    mutationFn: async (data: ExportForm & { action: 'download' | 'share' }) => {
      const payload = {
        adAccountId,
        metrics: selectedMetrics,
        dateRange: {
          startDate: data.startDate,
          endDate: data.endDate,
        },
        format: data.format,
        groupBy: data.groupBy,
      };

      if (data.action === 'share') {
        return apiRequest('POST', '/api/export/share', payload);
      } else {
        // For download, we need to handle the response differently
        const response = await fetch('/api/export/metrics', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error(`${response.status}: ${response.statusText}`);
        }

        // Get the filename from the Content-Disposition header
        const contentDisposition = response.headers.get('Content-Disposition');
        const filename = contentDisposition 
          ? contentDisposition.split('filename=')[1]?.replace(/"/g, '')
          : `export.${data.format}`;

        // Create blob and download
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        return { success: true };
      }
    },
    onSuccess: (data, variables) => {
      if (variables.action === 'share') {
        const shareData = data as any;
        toast({
          title: "Share Link Generated",
          description: (
            <div className="space-y-2">
              <p>Your report is ready to share!</p>
              <div className="flex items-center space-x-2">
                <Input 
                  value={shareData.shareUrl} 
                  readOnly 
                  className="text-xs"
                  onClick={(e) => {
                    e.currentTarget.select();
                    navigator.clipboard.writeText(shareData.shareUrl);
                    toast({ title: "Copied to clipboard!" });
                  }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Expires: {new Date(shareData.expiresAt).toLocaleDateString()}
              </p>
            </div>
          ),
        });
      } else {
        toast({
          title: "Export Complete",
          description: "Your metrics have been downloaded successfully.",
        });
      }
      setIsOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Export Failed",
        description: error.message || "Failed to export metrics",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ExportForm, action: 'download' | 'share') => {
    if (selectedMetrics.length === 0) {
      toast({
        title: "No Metrics Selected",
        description: "Please select at least one metric to export.",
        variant: "destructive",
      });
      return;
    }

    exportMutation.mutate({ ...data, action });
  };

  const toggleMetric = (metricId: string) => {
    setSelectedMetrics(prev => 
      prev.includes(metricId)
        ? prev.filter(id => id !== metricId)
        : [...prev, metricId]
    );
  };

  const selectAllMetrics = () => {
    setSelectedMetrics(availableMetrics.map(m => m.id));
  };

  const clearAllMetrics = () => {
    setSelectedMetrics([]);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>Export Metrics</span>
          </DialogTitle>
          <DialogDescription>
            Export your metrics data in various formats or generate a shareable link.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <div className="space-y-6">
            {/* Date Range */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4" />
                      <span>Start Date</span>
                    </FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4" />
                      <span>End Date</span>
                    </FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Format and Grouping */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="format"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Export Format</FormLabel>
                    <FormControl>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="csv">CSV (Excel Compatible)</SelectItem>
                          <SelectItem value="json">JSON</SelectItem>
                          <SelectItem value="excel">Excel (.xlsx)</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="groupBy"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Group By</FormLabel>
                    <FormControl>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="campaign">Campaign</SelectItem>
                          <SelectItem value="adset">Ad Set</SelectItem>
                          <SelectItem value="ad">Ad</SelectItem>
                          <SelectItem value="date">Date</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Metrics Selection */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="flex items-center space-x-2">
                  <Database className="h-4 w-4" />
                  <span>Select Metrics</span>
                </Label>
                <div className="space-x-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={selectAllMetrics}
                  >
                    Select All
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={clearAllMetrics}
                  >
                    Clear All
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-48 overflow-y-auto border rounded-lg p-4">
                {availableMetrics.map((metric) => (
                  <div key={metric.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={metric.id}
                      checked={selectedMetrics.includes(metric.id)}
                      onCheckedChange={() => toggleMetric(metric.id)}
                    />
                    <div className="flex flex-col space-y-1">
                      <Label htmlFor={metric.id} className="text-sm font-medium">
                        {metric.label}
                      </Label>
                      <Badge variant="secondary" className="text-xs">
                        {metric.category}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>

              {selectedMetrics.length > 0 && (
                <div className="border rounded-lg p-3">
                  <p className="text-sm font-medium mb-2">
                    Selected Metrics ({selectedMetrics.length}):
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {selectedMetrics.map((metricId) => {
                      const metric = availableMetrics.find(m => m.id === metricId);
                      return metric ? (
                        <Badge key={metric.id} variant="default" className="text-xs">
                          {metric.label}
                        </Badge>
                      ) : null;
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 pt-4">
              <Button
                type="button"
                onClick={() => onSubmit(form.getValues(), 'download')}
                disabled={exportMutation.isPending}
                className="flex-1"
              >
                <Download className="h-4 w-4 mr-2" />
                {exportMutation.isPending ? 'Exporting...' : 'Download'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onSubmit(form.getValues(), 'share')}
                disabled={exportMutation.isPending}
                className="flex-1"
              >
                <Share className="h-4 w-4 mr-2" />
                Generate Share Link
              </Button>
            </div>
          </div>
        </Form>
      </DialogContent>
    </Dialog>
  );
}