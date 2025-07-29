import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { 
  RefreshCw, 
  Plus, 
  ExternalLink,
  Users,
  Building
} from "lucide-react";
import { useState } from "react";

export default function ConnectedAccounts() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [syncingAccounts, setSyncingAccounts] = useState<Set<string>>(new Set());

  const { data: adAccounts, isLoading, error } = useQuery({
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

  const syncMutation = useMutation({
    mutationFn: async (accountId: string) => {
      const response = await apiRequest("POST", `/api/meta/ad-accounts/${accountId}/sync`, {
        syncType: 'insights',
      });
      return response.json();
    },
    onSuccess: (data, accountId) => {
      toast({
        title: "Sync Started",
        description: "Performance data sync initiated successfully.",
      });
      
      // Remove from syncing set after delay
      setTimeout(() => {
        setSyncingAccounts(prev => {
          const newSet = new Set(prev);
          newSet.delete(accountId);
          return newSet;
        });
      }, 2000);
      
      queryClient.invalidateQueries({ queryKey: ["/api/meta/ad-accounts"] });
    },
    onError: (error, accountId) => {
      setSyncingAccounts(prev => {
        const newSet = new Set(prev);
        newSet.delete(accountId);
        return newSet;
      });
      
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
        title: "Sync Failed",
        description: "Failed to sync account data. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleQuickSync = (accountId: string) => {
    setSyncingAccounts(prev => new Set(prev).add(accountId));
    syncMutation.mutate(accountId);
  };

  const formatLastSync = (lastSyncAt: string) => {
    const date = new Date(lastSyncAt);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6">
        <CardTitle className="text-lg font-semibold">Connected Ad Accounts</CardTitle>
        <Link href="/ad-accounts">
          <Button variant="outline" size="sm">
            <ExternalLink className="w-4 h-4 mr-1" />
            Manage
          </Button>
        </Link>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {isLoading && (
          <>
            {[1, 2].map((i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Skeleton className="w-10 h-10 rounded-lg" />
                  <div>
                    <Skeleton className="h-4 w-32 mb-1" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="h-6 w-16" />
              </div>
            ))}
          </>
        )}

        {error && (
          <div className="text-center py-4 text-gray-500">
            <Building className="w-8 h-8 mx-auto mb-2 text-gray-400" />
            <p className="text-sm">Failed to load ad accounts</p>
          </div>
        )}

        {!isLoading && !error && (!adAccounts || adAccounts.length === 0) && (
          <div className="text-center py-8">
            <Users className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <h3 className="text-sm font-medium text-gray-900 mb-1">No Connected Accounts</h3>
            <p className="text-sm text-gray-500 mb-4">
              Connect your Meta Business account to get started
            </p>
            <Link href="/meta-oauth">
              <Button size="sm" className="bg-primary hover:bg-primary/90">
                <Plus className="w-4 h-4 mr-1" />
                Connect Account
              </Button>
            </Link>
          </div>
        )}

        {adAccounts && adAccounts.length > 0 && (
          <>
            {adAccounts.slice(0, 3).map((account: any) => {
              const isSyncing = syncingAccounts.has(account.id) || syncMutation.isPending;
              
              return (
                <div key={account.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                      <Building className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 text-sm truncate max-w-[200px]" title={account.accountName}>
                        {account.accountName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {account.lastSyncAt ? formatLastSync(account.lastSyncAt) : "Never synced"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={account.isActive ? "default" : "secondary"} className="text-xs">
                      {account.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleQuickSync(account.id)}
                      disabled={isSyncing}
                      className="p-1 h-auto"
                    >
                      <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                    </Button>
                  </div>
                </div>
              );
            })}

            {adAccounts.length > 3 && (
              <div className="text-center pt-2">
                <Link href="/ad-accounts">
                  <Button variant="ghost" size="sm">
                    View all {adAccounts.length} accounts
                  </Button>
                </Link>
              </div>
            )}
          </>
        )}

        {/* Quick Add Account */}
        {adAccounts && adAccounts.length > 0 && (
          <Link href="/meta-oauth">
            <Button variant="outline" className="w-full mt-4 border-dashed">
              <Plus className="w-4 h-4 mr-2" />
              Connect New Ad Account
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
