import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Video, Image, Sparkles } from "lucide-react";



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
  const [selectedAnalysis, setSelectedAnalysis] = useState<any>(null);

  const { data: creatives = [], isLoading: creativesLoading } = useQuery<Creative[]>({
    queryKey: ["/api/creatives"],
  });

  const { data: aiInsights = [], isLoading: insightsLoading } = useQuery<any[]>({
    queryKey: ["/api/ai-insights"],
  });

  // Find analysis for a specific creative
  const getCreativeAnalysis = (creativeId: string) => {
    if (!aiInsights) return null;
    return aiInsights.find((insight: any) => 
      insight.type === 'creative_analysis' && 
      insight.metadata?.creativeId === creativeId
    );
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
            ) : creatives.length > 0 ? (
              creatives.map((creative) => (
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
                      {(() => {
                        const analysis = getCreativeAnalysis(creative.id);
                        if (analysis) {
                          return (
                            <Badge className="w-full justify-center bg-green-100 text-green-700 hover:bg-green-200 cursor-pointer" 
                                   onClick={() => setSelectedAnalysis(analysis)}>
                              <Sparkles className="h-3 w-3 mr-1" />
                              AI Analysis Available
                            </Badge>
                          );
                        } else {
                          return (
                            <Badge variant="secondary" className="w-full justify-center">
                              Pending Analysis
                            </Badge>
                          );
                        }
                      })()}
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
            {creativesLoading ? (
              <div className="col-span-full flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : (
              creatives.filter(c => c.videoUrl).map((creative) => (
                <Card key={creative.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg truncate">
                        {creative.name || creative.id}
                      </CardTitle>
                      <Video className="h-5 w-5 text-muted-foreground" />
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
                      {(() => {
                        const analysis = getCreativeAnalysis(creative.id);
                        if (analysis) {
                          return (
                            <Badge className="w-full justify-center bg-green-100 text-green-700 hover:bg-green-200 cursor-pointer" 
                                   onClick={() => setSelectedAnalysis(analysis)}>
                              <Sparkles className="h-3 w-3 mr-1" />
                              AI Analysis Available
                            </Badge>
                          );
                        } else {
                          return (
                            <Badge variant="secondary" className="w-full justify-center">
                              Pending Analysis
                            </Badge>
                          );
                        }
                      })()}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="image" className="mt-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {creativesLoading ? (
              <div className="col-span-full flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : (
              creatives.filter(c => c.imageUrl && !c.videoUrl).map((creative) => (
                <Card key={creative.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg truncate">
                        {creative.name || creative.id}
                      </CardTitle>
                      <Image className="h-5 w-5 text-muted-foreground" />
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
                      {(() => {
                        const analysis = getCreativeAnalysis(creative.id);
                        if (analysis) {
                          return (
                            <Badge className="w-full justify-center bg-green-100 text-green-700 hover:bg-green-200 cursor-pointer" 
                                   onClick={() => setSelectedAnalysis(analysis)}>
                              <Sparkles className="h-3 w-3 mr-1" />
                              AI Analysis Available
                            </Badge>
                          );
                        } else {
                          return (
                            <Badge variant="secondary" className="w-full justify-center">
                              Pending Analysis
                            </Badge>
                          );
                        }
                      })()}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      {selectedAnalysis && (
        <Dialog open={!!selectedAnalysis} onOpenChange={() => setSelectedAnalysis(null)}>
          <DialogContent className="sm:max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Creative Analysis Results</DialogTitle>
              <DialogDescription>
                AI-powered insights for your creative
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] pr-4">
              {(() => {
                try {
                  const analysis = typeof selectedAnalysis.metadata?.analysis === 'object' 
                    ? selectedAnalysis.metadata.analysis 
                    : JSON.parse(selectedAnalysis.description);
                  return renderAnalysisResult(analysis);
                } catch (e) {
                  return <p className="text-muted-foreground">Analysis data format error</p>;
                }
              })()}
            </ScrollArea>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}