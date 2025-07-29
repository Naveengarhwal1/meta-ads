import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Lightbulb, 
  Target, 
  TrendingUp, 
  Bookmark, 
  BookmarkCheck,
  Share, 
  ExternalLink,
  Sparkles,
  RefreshCw
} from "lucide-react";

export default function RecentInsights() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  const { data: insights, isLoading, error } = useQuery({
    queryKey: ["/api/ai-insights"],
    enabled: isAuthenticated,
    retry: (failureCount, error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return false;
      }
      return failureCount < 3;
    },
  });

  const { data: adAccounts } = useQuery({
    queryKey: ["/api/meta/ad-accounts"],
    enabled: isAuthenticated,
  });

  const bookmarkMutation = useMutation({
    mutationFn: async ({ insightId, isBookmarked }: { insightId: string; isBookmarked: boolean }) => {
      const response = await apiRequest("POST", `/api/ai-insights/${insightId}/bookmark`, {
        isBookmarked,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-insights"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update bookmark. Please try again.",
        variant: "destructive",
      });
    },
  });

  const generateInsightsMutation = useMutation({
    mutationFn: async (adAccountId: string) => {
      const response = await apiRequest("POST", "/api/ai-insights/generate", {
        adAccountId,
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Insights Generated",
        description: `Generated ${data.count} new AI insights based on your recent data.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/ai-insights"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Generation Failed",
        description: "Failed to generate new insights. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleBookmark = (insightId: string, currentlyBookmarked: boolean) => {
    bookmarkMutation.mutate({
      insightId,
      isBookmarked: !currentlyBookmarked,
    });
  };

  const handleGenerateInsights = () => {
    if (adAccounts && adAccounts.length > 0) {
      generateInsightsMutation.mutate(adAccounts[0].id);
    }
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'creative_performance':
        return Lightbulb;
      case 'performance_optimization':
        return TrendingUp;
      case 'analytics':
        return Target;
      default:
        return Sparkles;
    }
  };

  const getInsightColor = (type: string) => {
    switch (type) {
      case 'creative_performance':
        return "bg-primary/10 text-primary";
      case 'performance_optimization':
        return "bg-secondary/10 text-secondary";
      case 'analytics':
        return "bg-accent/10 text-accent";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high':
        return "bg-red-100 text-red-800";
      case 'medium':
        return "bg-yellow-100 text-yellow-800";
      case 'low':
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  return (
    <Card className="mb-8">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6">
        <CardTitle className="text-lg font-semibold">Recent AI Insights</CardTitle>
        <div className="flex items-center space-x-2">
          {adAccounts && adAccounts.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleGenerateInsights}
              disabled={generateInsightsMutation.isPending}
            >
              {generateInsightsMutation.isPending ? (
                <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 mr-1" />
              )}
              Generate
            </Button>
          )}
          <Button variant="outline" size="sm">
            <ExternalLink className="w-4 h-4 mr-1" />
            View All
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {isLoading && (
          <>
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                <Skeleton className="w-10 h-10 rounded-lg flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-3 w-full mb-2" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="w-8 h-8" />
              </div>
            ))}
          </>
        )}

        {!isLoading && (!insights || insights.length === 0) && (
          <div className="text-center py-12">
            <Lightbulb className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <h3 className="text-sm font-medium text-gray-900 mb-1">No AI Insights Yet</h3>
            <p className="text-sm text-gray-500 mb-4">
              Connect your ad accounts and sync data to start receiving AI-powered insights
            </p>
            {adAccounts && adAccounts.length > 0 && (
              <Button
                onClick={handleGenerateInsights}
                disabled={generateInsightsMutation.isPending}
                className="bg-primary hover:bg-primary/90"
              >
                {generateInsightsMutation.isPending ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 mr-2" />
                )}
                Generate Insights
              </Button>
            )}
          </div>
        )}

        {insights && insights.length > 0 && (
          <>
            {insights.slice(0, 4).map((insight: any) => {
              const InsightIcon = getInsightIcon(insight.type);
              
              return (
                <div key={insight.id} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${getInsightColor(insight.type)}`}>
                    <InsightIcon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="text-sm font-medium text-gray-900 line-clamp-2">
                        {insight.title}
                      </h4>
                      <div className="flex items-center space-x-1 ml-2">
                        {insight.impact && (
                          <Badge variant="secondary" className={`text-xs ${getImpactColor(insight.impact)}`}>
                            {insight.impact}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                      {insight.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 text-xs text-gray-500">
                        {insight.confidence && (
                          <span>
                            {Math.round(parseFloat(insight.confidence) * 100)}% confidence
                          </span>
                        )}
                        <span>{formatTimeAgo(insight.createdAt)}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => handleBookmark(insight.id, insight.isBookmarked)}
                          disabled={bookmarkMutation.isPending}
                        >
                          {insight.isBookmarked ? (
                            <BookmarkCheck className="h-4 w-4 text-green-600" />
                          ) : (
                            <Bookmark className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                          )}
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <Share className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {insights.length > 4 && (
              <div className="text-center pt-4">
                <Button variant="outline" size="sm">
                  View {insights.length - 4} more insights
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
