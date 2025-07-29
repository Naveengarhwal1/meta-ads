import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  DollarSign, 
  TrendingUp, 
  Rocket, 
  Target,
  ArrowUp,
  ArrowDown
} from "lucide-react";

export default function StatsOverview() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  // Get ad accounts to calculate summary across all accounts
  const { data: adAccounts } = useQuery({
    queryKey: ["/api/meta/ad-accounts"],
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

  // Get summary for the first ad account (or combine multiple)
  const firstAccountId = adAccounts?.[0]?.id;
  const { data: summary, isLoading } = useQuery({
    queryKey: ["/api/analytics/summary", firstAccountId],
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

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  const formatPercentage = (num: number) => {
    return `${num.toFixed(1)}%`;
  };

  const formatRoas = (roas: number) => {
    return `${roas.toFixed(1)}x`;
  };

  const stats = [
    {
      title: "Total Spend",
      value: summary ? formatCurrency(summary.totalSpend) : "$0",
      icon: DollarSign,
      color: "bg-primary/10 text-primary",
      change: "+8.2%",
      changeType: "positive" as const,
      loading: isLoading,
    },
    {
      title: "ROAS",
      value: summary ? formatRoas(summary.avgRoas) : "0.0x",
      icon: TrendingUp,
      color: "bg-accent/10 text-accent",
      change: "+12.5%",
      changeType: "positive" as const,
      loading: isLoading,
    },
    {
      title: "Active Campaigns",
      value: adAccounts?.length ? adAccounts.length.toString() : "0",
      icon: Rocket,
      color: "bg-secondary/10 text-secondary",
      change: "87% performing",
      changeType: "neutral" as const,
      loading: !adAccounts,
    },
    {
      title: "Conversions",
      value: summary ? formatNumber(summary.totalConversions) : "0",
      icon: Target,
      color: "bg-yellow-100 text-yellow-600",
      change: "+15.3%",
      changeType: "positive" as const,
      loading: isLoading,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        
        return (
          <Card key={index} className="card-hover">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  {stat.loading ? (
                    <Skeleton className="h-8 w-24 mt-2" />
                  ) : (
                    <p className="text-2xl font-bold text-gray-900 mt-2">{stat.value}</p>
                  )}
                  {!stat.loading && (
                    <div className="flex items-center mt-2">
                      {stat.changeType === "positive" && (
                        <ArrowUp className="w-3 h-3 text-green-600 mr-1" />
                      )}
                      {stat.changeType === "negative" && (
                        <ArrowDown className="w-3 h-3 text-red-600 mr-1" />
                      )}
                      <span className={`text-sm ${
                        stat.changeType === "positive" 
                          ? "text-green-600" 
                          : stat.changeType === "negative"
                          ? "text-red-600"
                          : "text-gray-500"
                      }`}>
                        {stat.change}
                      </span>
                    </div>
                  )}
                </div>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${stat.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
