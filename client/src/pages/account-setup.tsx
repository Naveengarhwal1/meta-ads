import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Plus, Save, Settings, Target, BarChart3, Brain } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { AccountSettings, CustomMetric } from "@shared/schema";

// Form schemas
const accountSettingsSchema = z.object({
  companyName: z.string().optional(),
  industry: z.string().optional(),
  companySize: z.string().optional(),
  businessGoals: z.string().optional(),
  brandGuidelines: z.string().optional(),
  targetCustomers: z.string().optional(),
  competitiveAdvantages: z.string().optional(),
  aiTone: z.string().default("professional"),
  responseLength: z.string().default("balanced"),
  includeRecommendations: z.boolean().default(true),
  focusAreas: z.array(z.string()).default([]),
  defaultMetrics: z.array(z.string()).default([]),
  dashboardLayout: z.string().default("grid"),
  adAccountId: z.string(),
});

const customMetricSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  numerator: z.string().min(1, "Numerator is required"),
  denominator: z.string().optional(),
  formula: z.string().optional(),
  displayFormat: z.string().default("number"),
  decimalPlaces: z.number().default(2),
  category: z.string().default("custom"),
  adAccountId: z.string(),
});

type AccountSettingsForm = z.infer<typeof accountSettingsSchema>;
type CustomMetricForm = z.infer<typeof customMetricSchema>;

// Available metrics will be fetched dynamically from the API

const FOCUS_AREAS = [
  "Creative optimization",
  "Audience targeting", 
  "Budget management",
  "Performance analysis",
  "Campaign strategy",
  "ROI improvement"
];

export default function AccountSetup() {
  const [location] = useLocation();
  const urlParams = location.includes('?') ? new URLSearchParams(location.split('?')[1]) : new URLSearchParams();
  const initialAdAccountId = urlParams.get("adAccountId");
  
  const [selectedAdAccountId, setSelectedAdAccountId] = useState<string>(initialAdAccountId || "");
  const [isCustomMetricDialogOpen, setIsCustomMetricDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("ai-training");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch available ad accounts
  const { data: adAccounts = [], isLoading: accountsLoading } = useQuery({
    queryKey: ["/api/meta/ad-accounts"],
  });

  // Fetch current settings
  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: [`/api/account-settings/${selectedAdAccountId}`],
    enabled: !!selectedAdAccountId,
  });

  // Fetch available metrics dynamically from Meta API
  const { data: availableMetricsData, isLoading: availableMetricsLoading } = useQuery({
    queryKey: [`/api/available-metrics/${selectedAdAccountId}`],
    enabled: !!selectedAdAccountId,
  });

  // Fetch custom metrics
  const { data: customMetrics = [], isLoading: metricsLoading } = useQuery({
    queryKey: [`/api/custom-metrics/${selectedAdAccountId}`],
    enabled: !!selectedAdAccountId,
  });

  const availableMetrics = availableMetricsData?.metrics || [];

  // Account settings form
  const settingsForm = useForm<AccountSettingsForm>({
    resolver: zodResolver(accountSettingsSchema),
    defaultValues: {
      adAccountId: selectedAdAccountId || "",
      aiTone: "professional",
      responseLength: "balanced",
      includeRecommendations: true,
      focusAreas: [],
      defaultMetrics: ["impressions", "clicks", "ctr", "spend", "conversions"],
      dashboardLayout: "grid",
    },
  });

  // Custom metric form
  const customMetricForm = useForm<CustomMetricForm>({
    resolver: zodResolver(customMetricSchema),
    defaultValues: {
      adAccountId: selectedAdAccountId || "",
      displayFormat: "number",
      decimalPlaces: 2,
      category: "custom",
    },
  });

  // Update form when settings load or account changes
  useEffect(() => {
    if (settings && typeof settings === 'object') {
      const settingsData = settings as any;
      settingsForm.reset({
        ...settingsData,
        adAccountId: selectedAdAccountId || "",
        focusAreas: Array.isArray(settingsData.focusAreas) ? settingsData.focusAreas : [],
        defaultMetrics: Array.isArray(settingsData.defaultMetrics) ? settingsData.defaultMetrics : [],
      });
    }
  }, [settings, settingsForm, selectedAdAccountId]);

  // Update custom metric form when account changes
  useEffect(() => {
    customMetricForm.setValue("adAccountId", selectedAdAccountId || "");
  }, [selectedAdAccountId, customMetricForm]);

  // Save settings mutation
  const saveSettingsMutation = useMutation({
    mutationFn: async (data: AccountSettingsForm) => {
      return apiRequest('/api/account-settings', 'POST', data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Account settings saved successfully",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/account-settings/${selectedAdAccountId}`] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save settings",
        variant: "destructive",
      });
    },
  });

  // Create custom metric mutation
  const createMetricMutation = useMutation({
    mutationFn: async (data: CustomMetricForm) => {
      return apiRequest('/api/custom-metrics', 'POST', data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Custom metric created successfully",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/custom-metrics/${selectedAdAccountId}`] });
      setIsCustomMetricDialogOpen(false);
      customMetricForm.reset({
        adAccountId: selectedAdAccountId || "",
        displayFormat: "number",
        decimalPlaces: 2,
        category: "custom",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create custom metric",
        variant: "destructive",
      });
    },
  });

  const onSettingsSubmit = (data: AccountSettingsForm) => {
    saveSettingsMutation.mutate(data);
  };

  const onCustomMetricSubmit = (data: CustomMetricForm) => {
    createMetricMutation.mutate(data);
  };

  const selectedMetrics = settingsForm.watch("defaultMetrics") || [];

  // Find selected account details
  const selectedAccount = Array.isArray(adAccounts) 
    ? adAccounts.find((account: any) => account.id === selectedAdAccountId) 
    : null;

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Account Setup</h1>
        <p className="text-muted-foreground">
          Configure AI training, preferences, and custom metrics for your ad accounts.
        </p>
      </div>

      {/* Ad Account Selector */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Select Ad Account</CardTitle>
          <CardDescription>
            Choose the ad account you want to configure
          </CardDescription>
        </CardHeader>
        <CardContent>
          {accountsLoading ? (
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
              <span className="text-sm text-muted-foreground">Loading ad accounts...</span>
            </div>
          ) : !adAccounts || !Array.isArray(adAccounts) || adAccounts.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-muted-foreground mb-4">No ad accounts found.</p>
              <Button asChild>
                <Link href="/meta-oauth">Connect Meta Account</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <Select value={selectedAdAccountId} onValueChange={setSelectedAdAccountId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select an ad account" />
                </SelectTrigger>
                <SelectContent>
                  {Array.isArray(adAccounts) && adAccounts.map((account: any) => (
                    <SelectItem key={account.id} value={account.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{account.accountName}</span>
                        <Badge variant={account.isActive ? "default" : "secondary"} className="ml-2">
                          {account.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {selectedAccount && (
                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <span>ID: {selectedAccount.accountId}</span>
                  <span>Currency: {selectedAccount.currency}</span>
                  <span>Timezone: {selectedAccount.timezone}</span>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Show configuration only when account is selected */}
      {!selectedAdAccountId ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <Settings className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Select an Ad Account</h3>
              <p className="text-muted-foreground">
                Please select an ad account above to configure its settings.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="ai-training" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            AI Training
          </TabsTrigger>
          <TabsTrigger value="ai-settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            AI Settings
          </TabsTrigger>
          <TabsTrigger value="metrics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Default Metrics
          </TabsTrigger>
          <TabsTrigger value="custom-metrics" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Custom Metrics
          </TabsTrigger>
        </TabsList>

        <Form {...settingsForm}>
          <form onSubmit={settingsForm.handleSubmit(onSettingsSubmit)} className="space-y-6">
            
            <TabsContent value="ai-training">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5" />
                    Train our AI about your ad account and company
                  </CardTitle>
                  <CardDescription>
                    You can tell our AI about your company, goals, brand guidelines, who are your ideal 
                    customers, what value groups do they belong to, and what are the angles which has 
                    worked in past.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={settingsForm.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Your company name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={settingsForm.control}
                      name="industry"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Industry</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., E-commerce, SaaS, Healthcare" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={settingsForm.control}
                      name="companySize"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Size</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select company size" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="startup">Startup (1-10 employees)</SelectItem>
                              <SelectItem value="small">Small (11-50 employees)</SelectItem>
                              <SelectItem value="medium">Medium (51-200 employees)</SelectItem>
                              <SelectItem value="enterprise">Enterprise (200+ employees)</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={settingsForm.control}
                    name="businessGoals"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Business Goals</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Describe your main business goals and objectives..."
                            className="min-h-[100px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={settingsForm.control}
                    name="brandGuidelines"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Brand Guidelines</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Share your brand voice, tone, values, and messaging guidelines..."
                            className="min-h-[100px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={settingsForm.control}
                    name="targetCustomers"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Customers</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Describe your ideal customers, demographics, interests, and behaviors..."
                            className="min-h-[100px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={settingsForm.control}
                    name="competitiveAdvantages"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Competitive Advantages</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="What makes you different from competitors? What angles have worked in the past?"
                            className="min-h-[100px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="ai-settings">
              <Card>
                <CardHeader>
                  <CardTitle>Customize AI response</CardTitle>
                  <CardDescription>
                    In the 2nd section of Add Account Instructions, you can define how would you like 
                    OptOut AI to respond.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={settingsForm.control}
                    name="aiTone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>AI Tone</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-wrap gap-4"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="professional" id="professional" />
                              <Label htmlFor="professional">Professional</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="casual" id="casual" />
                              <Label htmlFor="casual">Casual</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="technical" id="technical" />
                              <Label htmlFor="technical">Technical</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="creative" id="creative" />
                              <Label htmlFor="creative">Creative</Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={settingsForm.control}
                    name="responseLength"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Response Length</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-wrap gap-4"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="concise" id="concise" />
                              <Label htmlFor="concise">Concise</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="balanced" id="balanced" />
                              <Label htmlFor="balanced">Balanced</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="detailed" id="detailed" />
                              <Label htmlFor="detailed">Detailed</Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={settingsForm.control}
                    name="includeRecommendations"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Include actionable recommendations</FormLabel>
                          <FormDescription>
                            AI will provide specific recommendations alongside insights
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={settingsForm.control}
                    name="focusAreas"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Focus Areas</FormLabel>
                        <FormDescription>
                          Select areas where you want the AI to focus its analysis
                        </FormDescription>
                        <div className="grid grid-cols-2 gap-3">
                          {FOCUS_AREAS.map((area) => (
                            <div key={area} className="flex items-center space-x-2">
                              <Checkbox
                                id={area}
                                checked={field.value?.includes(area)}
                                onCheckedChange={(checked) => {
                                  const current = field.value || [];
                                  if (checked) {
                                    field.onChange([...current, area]);
                                  } else {
                                    field.onChange(current.filter((item) => item !== area));
                                  }
                                }}
                              />
                              <Label htmlFor={area} className="text-sm">
                                {area}
                              </Label>
                            </div>
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="metrics">
              <Card>
                <CardHeader>
                  <CardTitle>Default Metric</CardTitle>
                  <CardDescription>
                    It's the list of metrics which you would like to see in your every report by default. 
                    Sequence of the metrics on the dashboard would be shown in the same sequence as 
                    mentioned here.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={settingsForm.control}
                    name="defaultMetrics"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Select Default Metrics</FormLabel>
                        {availableMetricsLoading ? (
                          <div className="flex items-center space-x-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                            <span className="text-sm text-muted-foreground">Loading available metrics...</span>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {availableMetrics.map((metric: any) => (
                              <div key={metric.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={metric.id}
                                checked={field.value?.includes(metric.id)}
                                onCheckedChange={(checked) => {
                                  const current = field.value || [];
                                  if (checked) {
                                    field.onChange([...current, metric.id]);
                                  } else {
                                    field.onChange(current.filter((item) => item !== metric.id));
                                  }
                                }}
                              />
                              <Label htmlFor={metric.id} className="text-sm">
                                {metric.label}
                              </Label>
                                <Badge variant="secondary" className="text-xs">
                                  {metric.category}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {selectedMetrics.length > 0 && (
                    <div className="border rounded-lg p-4">
                      <h4 className="font-medium mb-3">Selected Metrics Preview:</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedMetrics.map((metricId) => {
                          const metric = availableMetrics.find((m: any) => m.id === metricId);
                          return metric ? (
                            <Badge key={metric.id} variant="default">
                              {metric.label}
                            </Badge>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="custom-metrics">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    Define Custom Metric  
                    <Dialog open={isCustomMetricDialogOpen} onOpenChange={setIsCustomMetricDialogOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm">
                          <Plus className="h-4 w-4 mr-2" />
                          Create Custom Metric
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle>Create custom metric</DialogTitle>
                          <DialogDescription>
                            Define your custom metric by selecting numerator and denominator fields.
                          </DialogDescription>
                        </DialogHeader>
                        <Form {...customMetricForm}>
                          <form onSubmit={customMetricForm.handleSubmit(onCustomMetricSubmit)} className="space-y-4">
                            <FormField
                              control={customMetricForm.control}
                              name="name"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Metric Name</FormLabel>
                                  <FormControl>
                                    <Input placeholder="e.g., Click-to-Purchase Rate" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={customMetricForm.control}
                              name="description"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Description (Optional)</FormLabel>
                                  <FormControl>
                                    <Textarea
                                      placeholder="Brief description of what this metric measures..."
                                      className="min-h-[60px]"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <div className="grid grid-cols-2 gap-4">
                              <FormField
                                control={customMetricForm.control}
                                name="numerator"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Numerator</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                      <FormControl>
                                        <SelectTrigger>
                                          <SelectValue placeholder="Select field" />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        <SelectItem value="conversions">Conversions</SelectItem>
                                        <SelectItem value="clicks">Clicks</SelectItem>
                                        <SelectItem value="impressions">Impressions</SelectItem>
                                        <SelectItem value="spend">Spend</SelectItem>
                                        <SelectItem value="reach">Reach</SelectItem>
                                      </SelectContent>
                                    </Select>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              <FormField
                                control={customMetricForm.control}
                                name="denominator"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Denominator</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                      <FormControl>
                                        <SelectTrigger>
                                          <SelectValue placeholder="Select field" />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        <SelectItem value="clicks">Clicks</SelectItem>
                                        <SelectItem value="impressions">Impressions</SelectItem>
                                        <SelectItem value="spend">Spend</SelectItem>
                                        <SelectItem value="reach">Reach</SelectItem>
                                        <SelectItem value="conversions">Conversions</SelectItem>
                                      </SelectContent>
                                    </Select>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>

                            <FormField
                              control={customMetricForm.control}
                              name="displayFormat"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Display Format</FormLabel>
                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="number">Number</SelectItem>
                                      <SelectItem value="percentage">Percentage</SelectItem>
                                      <SelectItem value="currency">Currency</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <DialogFooter>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsCustomMetricDialogOpen(false)}
                              >
                                Cancel
                              </Button>
                              <Button type="submit" disabled={createMetricMutation.isPending}>
                                {createMetricMutation.isPending ? "Creating..." : "Create"}
                              </Button>
                            </DialogFooter>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>
                  </CardTitle>
                  <CardDescription>
                    You can define and create your custom metrics on the platform. Head on the Setup 
                    button and click on custom metric.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {metricsLoading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading custom metrics...</div>
                  ) : !customMetrics || (customMetrics as CustomMetric[]).length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No custom metrics created yet. Click "Create Custom Metric" to get started.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {(customMetrics as CustomMetric[]).map((metric) => (
                        <div key={metric.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-medium">{metric.name}</h4>
                              {metric.description && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  {metric.description}
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-2">
                                <Badge variant="outline">{metric.numerator}</Badge>
                                <span className="text-muted-foreground">/</span>
                                <Badge variant="outline">{metric.denominator || "1"}</Badge>
                                <Badge variant="secondary">{metric.displayFormat}</Badge>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <div className="flex justify-end pt-6 border-t">
              <Button 
                type="submit" 
                disabled={saveSettingsMutation.isPending}
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {saveSettingsMutation.isPending ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </form>
        </Form>
      </Tabs>
      )}
    </div>
  );
}