import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle, XCircle, Video, Image } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface TestCreative {
  id: string;
  name: string;
  title: string;
  body: string;
  image_url?: string;
  video_url?: string;
  call_to_action_type: string;
  link_url: string;
  created_time: string;
  updated_time: string;
}

const TEST_VIDEO_CREATIVE: TestCreative = {
  id: 'test_video_creative_' + Date.now(),
  name: 'Test Video Ad Campaign',
  video_url: 'https://videos.pexels.com/video-files/3163534/3163534-uhd_2560_1440_30fps.mp4',
  title: 'Product Launch Video',
  body: 'Introducing our new product line',
  call_to_action_type: 'LEARN_MORE',
  link_url: 'https://example.com',
  created_time: new Date().toISOString(),
  updated_time: new Date().toISOString()
};

const TEST_IMAGE_CREATIVE: TestCreative = {
  id: 'test_image_creative_' + Date.now(),
  name: 'Test Image Ad Campaign',
  image_url: 'https://images.pexels.com/photos/270348/pexels-photo-270348.jpeg',
  title: 'Product Image Ad',
  body: 'Check out our amazing product',
  call_to_action_type: 'SHOP_NOW',
  link_url: 'https://example.com',
  created_time: new Date().toISOString(),
  updated_time: new Date().toISOString()
};

export default function TestCreativeAnalysis() {
  const { toast } = useToast();
  const [testStatus, setTestStatus] = useState<{
    video?: { status: 'pending' | 'running' | 'success' | 'failed'; result?: any };
    image?: { status: 'pending' | 'running' | 'success' | 'failed'; result?: any };
  }>({
    video: { status: 'pending' },
    image: { status: 'pending' }
  });

  // Get ad accounts
  const { data: adAccounts } = useQuery({
    queryKey: ['/api/meta/ad-accounts']
  });

  const adAccountId = adAccounts?.[0]?.id;

  // Test creative insertion and analysis
  const testCreativeMutation = useMutation({
    mutationFn: async (creative: TestCreative) => {
      return apiRequest('/api/test/creative', 'POST', {
        adAccountId,
        creative
      });
    },
    onSuccess: async (data, creative) => {
      const type = creative.video_url ? 'video' : 'image';
      setTestStatus(prev => ({
        ...prev,
        [type]: { status: 'running', result: data }
      }));

      // Poll for analysis results
      const pollForAnalysis = async () => {
        for (let i = 0; i < 10; i++) {
          await new Promise(resolve => setTimeout(resolve, 3000));
          
          const response = await fetch('/api/ai-insights', {
            headers: {
              'Accept': 'application/json'
            },
            credentials: 'include'
          });
          const insights = await response.json();
          const analysis = insights.find((insight: any) => 
            insight.metadata?.creativeId === creative.id &&
            insight.type === 'creative_analysis'
          );

          if (analysis) {
            setTestStatus(prev => ({
              ...prev,
              [type]: { status: 'success', result: analysis }
            }));
            toast({
              title: `${type === 'video' ? 'Video' : 'Image'} Analysis Complete`,
              description: 'Creative was successfully analyzed by Gemini AI'
            });
            return;
          }
        }

        setTestStatus(prev => ({
          ...prev,
          [type]: { status: 'failed', result: 'Analysis timed out' }
        }));
      };

      pollForAnalysis();
    },
    onError: (error: any, creative) => {
      const type = creative.video_url ? 'video' : 'image';
      setTestStatus(prev => ({
        ...prev,
        [type]: { status: 'failed', result: error.message }
      }));
      toast({
        title: "Test Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const runTests = async () => {
    if (!adAccountId) {
      toast({
        title: "No Ad Account",
        description: "Please connect a Meta ad account first",
        variant: "destructive"
      });
      return;
    }

    // Reset status
    setTestStatus({
      video: { status: 'running' },
      image: { status: 'running' }
    });

    // Run tests
    testCreativeMutation.mutate(TEST_VIDEO_CREATIVE);
    setTimeout(() => {
      testCreativeMutation.mutate(TEST_IMAGE_CREATIVE);
    }, 1000);
  };

  const renderAnalysisResult = (analysis: any) => {
    if (!analysis?.metadata?.analysis) return null;
    
    const data = analysis.metadata.analysis;
    return (
      <div className="space-y-3 text-sm">
        <Badge variant="outline">{data.ad_type === 'video' ? 'Video Ad' : 'Static Ad'}</Badge>
        <div className="space-y-2">
          {Object.entries(data).map(([key, value]: [string, any]) => {
            if (key === 'ad_type') return null;
            return (
              <div key={key} className="border rounded p-2">
                <div className="font-medium text-xs text-muted-foreground">
                  {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </div>
                {typeof value === 'object' && value.tag && value.explanation && (
                  <div className="mt-1">
                    <Badge variant="secondary" className="text-xs">{value.tag}</Badge>
                    <p className="text-xs mt-1">{value.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle>Creative Analysis Test Suite</CardTitle>
          <CardDescription>
            Test automatic creative analysis for video and image ads using Gemini AI
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {!adAccountId ? (
            <Alert>
              <AlertDescription>
                Please connect a Meta ad account to run tests
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <Button 
                onClick={runTests} 
                disabled={testCreativeMutation.isPending}
                className="w-full"
              >
                {testCreativeMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Running Tests...
                  </>
                ) : (
                  'Run Creative Analysis Tests'
                )}
              </Button>

              <div className="grid gap-4 md:grid-cols-2">
                {/* Video Test */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Video className="w-4 h-4" />
                      Video Creative Test
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {testStatus.video?.status === 'pending' && (
                      <p className="text-sm text-muted-foreground">Test not started</p>
                    )}
                    {testStatus.video?.status === 'running' && (
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span className="text-sm">Analyzing video creative...</span>
                      </div>
                    )}
                    {testStatus.video?.status === 'success' && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-green-600">
                          <CheckCircle className="h-4 w-4" />
                          <span className="text-sm font-medium">Success</span>
                        </div>
                        {renderAnalysisResult(testStatus.video.result)}
                      </div>
                    )}
                    {testStatus.video?.status === 'failed' && (
                      <div className="flex items-center gap-2 text-red-600">
                        <XCircle className="h-4 w-4" />
                        <span className="text-sm">{testStatus.video.result}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Image Test */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Image className="w-4 h-4" />
                      Image Creative Test
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {testStatus.image?.status === 'pending' && (
                      <p className="text-sm text-muted-foreground">Test not started</p>
                    )}
                    {testStatus.image?.status === 'running' && (
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span className="text-sm">Analyzing image creative...</span>
                      </div>
                    )}
                    {testStatus.image?.status === 'success' && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-green-600">
                          <CheckCircle className="h-4 w-4" />
                          <span className="text-sm font-medium">Success</span>
                        </div>
                        {renderAnalysisResult(testStatus.image.result)}
                      </div>
                    )}
                    {testStatus.image?.status === 'failed' && (
                      <div className="flex items-center gap-2 text-red-600">
                        <XCircle className="h-4 w-4" />
                        <span className="text-sm">{testStatus.image.result}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="text-sm text-muted-foreground space-y-1">
                <p>• Tests use sample video and image URLs from Pexels</p>
                <p>• Gemini AI analyzes the creative content automatically</p>
                <p>• Results are stored as AI insights in the database</p>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}