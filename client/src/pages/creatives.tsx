import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Video, Image, Sparkles } from "lucide-react";
import { useAdAccount } from "@/contexts/AdAccountContext";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";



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
  const [isSyncing, setIsSyncing] = useState(false);
  const { selectedAdAccount } = useAdAccount();
  const { toast } = useToast();

  // Debug logging
  console.log('CreativesPage - selectedAdAccount:', selectedAdAccount);

  const { data: creatives = [], isLoading: creativesLoading } = useQuery<Creative[]>({
    queryKey: ["/api/creatives", selectedAdAccount?.id],
    enabled: !!selectedAdAccount,
    queryFn: async () => {
      const response = await fetch(`/api/creatives?adAccountId=${selectedAdAccount?.id}`);
      if (!response.ok) throw new Error('Failed to fetch creatives');
      const data = await response.json();
      console.log('Creatives API response:', data);
      return data;
    }
  });

  const { data: aiInsights = [], isLoading: insightsLoading } = useQuery<any[]>({
    queryKey: ["/api/ai-insights", selectedAdAccount?.id],
    enabled: !!selectedAdAccount,
    queryFn: async () => {
      const response = await fetch(`/api/ai-insights?adAccountId=${selectedAdAccount?.id}`);
      if (!response.ok) throw new Error('Failed to fetch insights');
      return response.json();
    }
  });

  // Find analysis for a specific creative
  const getCreativeAnalysis = (creativeId: string) => {
    if (!aiInsights) return null;
    return aiInsights.find((insight: any) => 
      insight.type === 'creative_analysis' && 
      insight.metadata?.creativeId === creativeId
    );
  };

  const handleSync = async () => {
    console.log('handleSync called');
    console.log('selectedAdAccount:', selectedAdAccount);
    
    if (!selectedAdAccount) {
      toast({
        title: "No ad account selected",
        description: "Please select an ad account first",
        variant: "destructive",
      });
      return;
    }

    setIsSyncing(true);
    const syncUrl = `/api/meta/ad-accounts/${selectedAdAccount.id}/sync`;
    console.log('Sync URL:', syncUrl);
    
    try {
      const response = await fetch(syncUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          syncType: 'full_sync'
        }),
      });

      console.log('Sync response status:', response.status);
      const responseData = await response.json();
      console.log('Sync response data:', responseData);

      if (!response.ok) {
        throw new Error(responseData.message || 'Failed to start sync');
      }

      toast({
        title: "Sync started",
        description: "Your ad account data is being synced. This may take a few minutes.",
      });

      // Poll for updates after a delay
      setTimeout(() => {
        console.log('Invalidating queries after sync...');
        queryClient.invalidateQueries({ queryKey: ['/api/creatives', selectedAdAccount.id] });
        queryClient.invalidateQueries({ queryKey: ['/api/ai-insights', selectedAdAccount.id] });
      }, 5000);
    } catch (error) {
      console.error('Sync error:', error);
      toast({
        title: "Sync failed",
        description: error instanceof Error ? error.message : "Failed to sync ad account data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSyncing(false);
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
              <div className="col-span-full text-center py-8">
                <p className="text-muted-foreground mb-4">No creatives found. Sync your ad account to load creatives.</p>
                <div className="space-y-4">
                  <Button onClick={handleSync} disabled={isSyncing}>
                    {isSyncing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Syncing...
                      </>
                    ) : (
                      'Sync Ad Account'
                    )}
                  </Button>
                  
                  <div className="mt-4">
                    <Button 
                      variant="outline" 
                      onClick={async () => {
                        console.log('=== DIAGNOSTIC TEST ===');
                        console.log('Selected Ad Account:', selectedAdAccount);
                        
                        // Test 1: Check authentication
                        try {
                          const authResponse = await fetch('/api/auth/user', { credentials: 'include' });
                          console.log('Auth check:', authResponse.status, await authResponse.json());
                        } catch (e) {
                          console.error('Auth check failed:', e);
                        }
                        
                        // Test 2: Test sync endpoint
                        if (selectedAdAccount) {
                          try {
                            const syncUrl = `/api/meta/ad-accounts/${selectedAdAccount.id}/sync`;
                            console.log('Testing sync URL:', syncUrl);
                            const syncResponse = await fetch(syncUrl, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              credentials: 'include',
                              body: JSON.stringify({ syncType: 'full_sync' })
                            });
                            const syncData = await syncResponse.json();
                            console.log('Sync test response:', syncResponse.status, syncData);
                          } catch (e) {
                            console.error('Sync test failed:', e);
                          }
                        }
                        
                        toast({
                          title: "Diagnostic Complete",
                          description: "Check browser console for results (F12 → Console)"
                        });
                      }}
                    >
                      Run Diagnostic Test
                    </Button>
                  </div>
                </div>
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