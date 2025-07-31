import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Video, Image, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const analysisFormSchema = z.object({
  adAccountName: z.string().optional(),
  productLine: z.string().optional(),
  targetMarket: z.string().optional(),
  performanceGoals: z.string().optional(),
});

type AnalysisFormData = z.infer<typeof analysisFormSchema>;

interface Creative {
  id: string;
  adAccountId: string;
  name?: string;
  title?: string;
  body?: string;
  imageUrl?: string;
  videoUrl?: string;
  callToActionType?: string;
  linkUrl?: string;
  createdTime?: string;
}

interface VideoAdAnalysis {
  ad_type: "video";
  target_user_and_use_case: { tag: string; explanation: string };
  core_product_functionality: { tag: string; explanation: string };
  emotional_and_messaging_appeal: { tag: string; explanation: string };
  visual_and_audio_style: { tag: string; explanation: string };
}

interface StaticAdAnalysis {
  ad_type: "static";
  visual_theme_and_mood: { tag: string; explanation: string };
  core_message_or_benefit_highlighted: { tag: string; explanation: string };
  key_visual_elements: { tag: string; explanation: string };
  content_structure: { tag: string; explanation: string };
}

type CreativeAnalysis = VideoAdAnalysis | StaticAdAnalysis;

export default function CreativesPage() {
  const { toast } = useToast();
  const [selectedCreative, setSelectedCreative] = useState<Creative | null>(null);
  const [analysisResult, setAnalysisResult] = useState<CreativeAnalysis | null>(null);
  const [showAnalysisDialog, setShowAnalysisDialog] = useState(false);

  const form = useForm<AnalysisFormData>({
    resolver: zodResolver(analysisFormSchema),
    defaultValues: {
      adAccountName: "",
      productLine: "",
      targetMarket: "",
      performanceGoals: "",
    },
  });

  const { data: creatives, isLoading: creativesLoading } = useQuery({
    queryKey: ["/api/creatives"],
  });

  const analyzeMutation = useMutation({
    mutationFn: async ({ creativeId, data }: { creativeId: string; data: AnalysisFormData }) => {
      return apiRequest(`/api/creatives/${creativeId}/analyze`, {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: (data) => {
      setAnalysisResult(data.analysis);
      setShowAnalysisDialog(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/ai-insights"] });
      toast({
        title: "Analysis Complete",
        description: "Creative has been analyzed successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze creative",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AnalysisFormData) => {
    if (selectedCreative) {
      analyzeMutation.mutate({ creativeId: selectedCreative.id, data });
    }
  };

  const renderAnalysisResult = (analysis: CreativeAnalysis) => {
    if (analysis.ad_type === "video") {
      return (
        <div className="space-y-4">
          <Badge variant="secondary" className="mb-2">
            <Video className="w-3 h-3 mr-1" />
            Video Ad Analysis
          </Badge>
          <div className="grid gap-3">
            <div className="border rounded-lg p-3">
              <h5 className="font-medium text-sm mb-1">Target User & Use Case</h5>
              <Badge variant="outline" className="mb-1">{analysis.target_user_and_use_case.tag}</Badge>
              <p className="text-sm text-muted-foreground">{analysis.target_user_and_use_case.explanation}</p>
            </div>
            <div className="border rounded-lg p-3">
              <h5 className="font-medium text-sm mb-1">Core Product Functionality</h5>
              <Badge variant="outline" className="mb-1">{analysis.core_product_functionality.tag}</Badge>
              <p className="text-sm text-muted-foreground">{analysis.core_product_functionality.explanation}</p>
            </div>
            <div className="border rounded-lg p-3">
              <h5 className="font-medium text-sm mb-1">Emotional & Messaging Appeal</h5>
              <Badge variant="outline" className="mb-1">{analysis.emotional_and_messaging_appeal.tag}</Badge>
              <p className="text-sm text-muted-foreground">{analysis.emotional_and_messaging_appeal.explanation}</p>
            </div>
            <div className="border rounded-lg p-3">
              <h5 className="font-medium text-sm mb-1">Visual & Audio Style</h5>
              <Badge variant="outline" className="mb-1">{analysis.visual_and_audio_style.tag}</Badge>
              <p className="text-sm text-muted-foreground">{analysis.visual_and_audio_style.explanation}</p>
            </div>
          </div>
        </div>
      );
    } else {
      return (
        <div className="space-y-4">
          <Badge variant="secondary" className="mb-2">
            <Image className="w-3 h-3 mr-1" />
            Static Ad Analysis
          </Badge>
          <div className="grid gap-3">
            <div className="border rounded-lg p-3">
              <h5 className="font-medium text-sm mb-1">Visual Theme & Mood</h5>
              <Badge variant="outline" className="mb-1">{analysis.visual_theme_and_mood.tag}</Badge>
              <p className="text-sm text-muted-foreground">{analysis.visual_theme_and_mood.explanation}</p>
            </div>
            <div className="border rounded-lg p-3">
              <h5 className="font-medium text-sm mb-1">Core Message or Benefit</h5>
              <Badge variant="outline" className="mb-1">{analysis.core_message_or_benefit_highlighted.tag}</Badge>
              <p className="text-sm text-muted-foreground">{analysis.core_message_or_benefit_highlighted.explanation}</p>
            </div>
            <div className="border rounded-lg p-3">
              <h5 className="font-medium text-sm mb-1">Key Visual Elements</h5>
              <Badge variant="outline" className="mb-1">{analysis.key_visual_elements.tag}</Badge>
              <p className="text-sm text-muted-foreground">{analysis.key_visual_elements.explanation}</p>
            </div>
            <div className="border rounded-lg p-3">
              <h5 className="font-medium text-sm mb-1">Content Structure</h5>
              <Badge variant="outline" className="mb-1">{analysis.content_structure.tag}</Badge>
              <p className="text-sm text-muted-foreground">{analysis.content_structure.explanation}</p>
            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Creative Library</h1>
        <p className="text-muted-foreground">View and analyze your ad creatives with AI</p>
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">All Creatives</TabsTrigger>
          <TabsTrigger value="video">Video Ads</TabsTrigger>
          <TabsTrigger value="image">Image Ads</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {creativesLoading ? (
              <div className="col-span-full flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : creatives && creatives.length > 0 ? (
              creatives.map((creative: Creative) => (
                <Card key={creative.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg truncate">
                        {creative.name || creative.id}
                      </CardTitle>
                      {creative.videoUrl ? (
                        <Video className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <Image className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    {creative.title && (
                      <CardDescription className="line-clamp-2">{creative.title}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {creative.body && (
                        <p className="text-sm text-muted-foreground line-clamp-3">{creative.body}</p>
                      )}
                      {creative.callToActionType && (
                        <Badge variant="outline">{creative.callToActionType}</Badge>
                      )}
                      <Dialog open={showAnalysisDialog && selectedCreative?.id === creative.id} onOpenChange={(open) => {
                        if (!open) {
                          setShowAnalysisDialog(false);
                          setSelectedCreative(null);
                        }
                      }}>
                        <DialogTrigger asChild>
                          <Button
                            className="w-full"
                            variant="outline"
                            onClick={() => {
                              setSelectedCreative(creative);
                              setShowAnalysisDialog(true);
                            }}
                          >
                            <Sparkles className="h-4 w-4 mr-2" />
                            Analyze with AI
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Analyze Creative</DialogTitle>
                            <DialogDescription>
                              Provide context about your ad campaign for better analysis
                            </DialogDescription>
                          </DialogHeader>
                          <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                              <FormField
                                control={form.control}
                                name="adAccountName"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Ad Account Name</FormLabel>
                                    <FormControl>
                                      <Input placeholder="e.g., Summer Campaign 2024" {...field} />
                                    </FormControl>
                                    <FormDescription>
                                      The name of your ad account or campaign
                                    </FormDescription>
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name="productLine"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Product Line</FormLabel>
                                    <FormControl>
                                      <Input placeholder="e.g., Fitness Equipment" {...field} />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name="targetMarket"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Target Market</FormLabel>
                                    <FormControl>
                                      <Input placeholder="e.g., Health-conscious millennials" {...field} />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name="performanceGoals"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Performance Goals</FormLabel>
                                    <FormControl>
                                      <Input placeholder="e.g., Increase conversions by 20%" {...field} />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                              <Button type="submit" className="w-full" disabled={analyzeMutation.isPending}>
                                {analyzeMutation.isPending ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Analyzing...
                                  </>
                                ) : (
                                  <>
                                    <Sparkles className="mr-2 h-4 w-4" />
                                    Start Analysis
                                  </>
                                )}
                              </Button>
                            </form>
                          </Form>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full text-center py-8 text-muted-foreground">
                No creatives found. Sync your ad account to load creatives.
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="video" className="mt-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {creatives?.filter((c: Creative) => c.videoUrl).map((creative: Creative) => (
              <Card key={creative.id} className="hover:shadow-lg transition-shadow">
                {/* Same card content as above */}
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="image" className="mt-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {creatives?.filter((c: Creative) => c.imageUrl && !c.videoUrl).map((creative: Creative) => (
              <Card key={creative.id} className="hover:shadow-lg transition-shadow">
                {/* Same card content as above */}
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {analysisResult && (
        <Dialog open={!!analysisResult} onOpenChange={() => setAnalysisResult(null)}>
          <DialogContent className="sm:max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Creative Analysis Results</DialogTitle>
              <DialogDescription>
                AI-powered insights for your creative
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] pr-4">
              {renderAnalysisResult(analysisResult)}
            </ScrollArea>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}