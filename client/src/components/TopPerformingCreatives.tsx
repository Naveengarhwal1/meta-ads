import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  ArrowRight, 
  ExternalLink,
  Image as ImageIcon,
  Play,
  BarChart3,
  Eye
} from "lucide-react";

export default function TopPerformingCreatives() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  const { data: adAccounts } = useQuery({
    queryKey: ["/api/meta/ad-accounts"],
    enabled: isAuthenticated,
  });

  const firstAccountId = adAccounts?.[0]?.id;

  const { data: topCreatives, isLoading, error } = useQuery({
    queryKey: ["/api/analytics/top-creatives", firstAccountId],
    enabled: !!firstAccountId,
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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatPercentage = (num: number) => {
    return `${(num * 100).toFixed(1)}%`;
  };

  const formatRoas = (roas: number) => {
    return `${roas.toFixed(1)}x`;
  };

  const getPerformanceBadge = (roas: number) => {
    if (roas >= 4) return { label: "High Performance", color: "bg-green-100 text-green-800" };
    if (roas >= 2) return { label: "Good Performance", color: "bg-blue-100 text-blue-800" };
    if (roas >= 1) return { label: "Break Even", color: "bg-yellow-100 text-yellow-800" };
    return { label: "Needs Optimization", color: "bg-red-100 text-red-800" };
  };

  const getCreativeTypeIcon = (creative: any) => {
    if (creative.videoUrl) return Play;
    if (creative.imageUrl) return ImageIcon;
    return Eye;
  };

  const getPlaceholderImage = (index: number) => {
    const placeholders = [
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=250",
      "https://images.unsplash.com/photo-1560472355-536de3962603?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=250",
      "https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=250"
    ];
    return placeholders[index % placeholders.length];
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6">
        <CardTitle className="text-lg font-semibold">Top Performing Creatives</CardTitle>
        <Button variant="outline" size="sm">
          <BarChart3 className="w-4 h-4 mr-1" />
          Analyze All
        </Button>
      </CardHeader>
      
      <CardContent>
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="border border-gray-200 rounded-lg overflow-hidden">
                <Skeleton className="w-full h-40" />
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                  <Skeleton className="h-4 w-3/4 mb-1" />
                  <Skeleton className="h-3 w-1/2 mb-3" />
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-6 w-20" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && (!topCreatives || topCreatives.length === 0) && (
          <div className="text-center py-12">
            <Eye className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <h3 className="text-sm font-medium text-gray-900 mb-1">No Creative Data</h3>
            <p className="text-sm text-gray-500 mb-4">
              Connect ad accounts and sync data to see your top performing creatives
            </p>
            <Button variant="outline" size="sm">
              <ExternalLink className="w-4 h-4 mr-1" />
              View Creative Library
            </Button>
          </div>
        )}

        {topCreatives && topCreatives.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {topCreatives.slice(0, 3).map((item: any, index: number) => {
              const creative = item.creative;
              const performance = getPerformanceBadge(item.avgRoas);
              const CreativeIcon = getCreativeTypeIcon(creative);
              
              return (
                <div key={creative.id} className="border border-gray-200 rounded-lg overflow-hidden card-hover">
                  {/* Creative Preview */}
                  <div className="relative h-40 bg-gray-100">
                    {creative.imageUrl || creative.videoUrl ? (
                      <img 
                        src={creative.imageUrl || getPlaceholderImage(index)}
                        alt={creative.name || "Creative"}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = getPlaceholderImage(index);
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <CreativeIcon className="w-8 h-8 text-gray-400" />
                      </div>
                    )}
                    
                    {creative.videoUrl && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-12 bg-black/70 rounded-full flex items-center justify-center">
                          <Play className="w-6 h-6 text-white ml-1" />
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Creative Info */}
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="secondary" className={`text-xs ${performance.color}`}>
                        {performance.label}
                      </Badge>
                      <span className="text-sm font-semibold text-gray-900">
                        {formatPercentage(item.avgCtr)} CTR
                      </span>
                    </div>
                    
                    <h4 className="font-medium text-gray-900 mb-1 truncate" title={creative.name}>
                      {creative.name || "Unnamed Creative"}
                    </h4>
                    
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                      {creative.title || creative.body || "No description available"}
                    </p>
                    
                    <div className="flex items-center justify-between text-sm">
                      <div className="space-y-1">
                        <div className="text-gray-500">
                          ROAS: <span className="font-medium text-gray-900">{formatRoas(item.avgRoas)}</span>
                        </div>
                        <div className="text-gray-500">
                          Spend: <span className="font-medium text-gray-900">{formatCurrency(item.totalSpend)}</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
                        Analyze <ArrowRight className="w-3 h-3 ml-1" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* View More */}
        {topCreatives && topCreatives.length > 3 && (
          <div className="text-center mt-6">
            <Button variant="outline">
              View All {topCreatives.length} Creatives
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
