import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Loader2, 
  ArrowLeft, 
  RefreshCw, 
  Activity, 
  DollarSign, 
  Users,
  Calendar,
  ExternalLink,
  AlertCircle,
  Settings,
  Check,
  Trash2
} from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";

export default function AdAccounts() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [syncingAccounts, setSyncingAccounts] = useState<Set<string>>(new Set());

  // Get ad accounts
  const { data: adAccounts = [], isLoading, error, refetch } = useQuery({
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

  // Sync mutation
  const syncMutation = useMutation({
    mutationFn: async ({ accountId, syncType }: { accountId: string; syncType: string }) => {
      const response = await apiRequest("POST", `/api/meta/ad-accounts/${accountId}/sync`, {
        syncType,
      });
      return response.json();
    },
    onSuccess: (data, variables) => {
      toast({
        title: "Sync Started",
        description: `Data synchronization started for the selected ad account.`,
      });
      
      // Remove from syncing set after a delay
      setTimeout(() => {
        setSyncingAccounts(prev => {
          const newSet = new Set(prev);
          newSet.delete(variables.accountId);
          return newSet;
        });
      }, 3000);
      
      // Refresh accounts data
      queryClient.invalidateQueries({ queryKey: ["/api/meta/ad-accounts"] });
    },
    onError: (error, variables) => {
      setSyncingAccounts(prev => {
        const newSet = new Set(prev);
        newSet.delete(variables.accountId);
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
        description: "Failed to start data synchronization. Please try again.",
        variant: "destructive",
      });
    },
  });

  const selectAccountMutation = useMutation({
    mutationFn: async (accountId: string) => {
      const response = await apiRequest("POST", `/api/meta/ad-accounts/${accountId}/select`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Account Selected",
        description: "Your default ad account has been updated.",
      });
      // Refresh accounts data to show the new selection
      queryClient.invalidateQueries({ queryKey: ["/api/meta/ad-accounts"] });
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
        title: "Selection Failed",
        description: "Failed to update default ad account. Please try again.",
        variant: "destructive",
      });
    },
  });

  const removeAccountMutation = useMutation({
    mutationFn: async (accountId: string) => {
      const response = await apiRequest("DELETE", `/api/meta/ad-accounts/${accountId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Account Removed",
        description: "The ad account has been removed successfully.",
      });
      // Refresh accounts data
      queryClient.invalidateQueries({ queryKey: ["/api/meta/ad-accounts"] });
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
        title: "Removal Failed",
        description: "Failed to remove the ad account. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSync = (accountId: string, syncType: string = 'full_sync') => {
    setSyncingAccounts(prev => new Set(prev).add(accountId));
    syncMutation.mutate({ accountId, syncType });
  };

  const handleRemoveAccount = (accountId: string) => {
    if (confirm("Are you sure you want to remove this ad account? This action cannot be undone.")) {
      removeAccountMutation.mutate(accountId);
    }
  };

  const formatCurrency = (amount: string, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(parseFloat(amount));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Ad Accounts</h1>
                <p className="text-gray-600">
                  Manage your connected Meta ad accounts and sync data.
                </p>
              </div>
              <Button 
                variant="outline" 
                onClick={() => refetch()}
                disabled={isLoading}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
        </div>

        {/* Loading State */}
          {isLoading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

        {/* Error State */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Failed to load ad accounts. Please check your connection and try again.
              </AlertDescription>
            </Alert>
          )}

        {/* No Accounts State */}
          {!isLoading && !error && (!Array.isArray(adAccounts) || adAccounts.length === 0) && (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Users className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No Ad Accounts Found</h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto">
                    You don't have any connected ad accounts yet. Connect your Meta Business account to get started.
                  </p>
                  <Link href="/meta-oauth">
                    <Button className="bg-primary hover:bg-primary/90">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Connect Meta Account
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}

        {/* Ad Accounts Grid */}
          {Array.isArray(adAccounts) && adAccounts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {adAccounts.map((account: any) => {
                const isSyncing = syncingAccounts.has(account.id) || syncMutation.isPending;
                
                return (
                  <Card key={account.id} className="card-hover">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-lg truncate" title={account.accountName}>
                            {account.accountName}
                          </CardTitle>
                          <CardDescription className="flex items-center mt-1">
                            <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                              {account.accountId}
                            </span>
                          </CardDescription>
                        </div>
                        <Badge 
                          variant={account.isActive ? "default" : "secondary"}
                          className={account.isActive ? "bg-green-100 text-green-800" : ""}
                        >
                          {account.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Account Info */}
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center">
                          <DollarSign className="w-4 h-4 text-gray-400 mr-2" />
                          <span className="text-gray-600">{account.currency}</span>
                        </div>
                        <div className="flex items-center">
                          <Activity className="w-4 h-4 text-gray-400 mr-2" />
                          <span className="text-gray-600">{account.timezone}</span>
                        </div>
                      </div>

                      {/* Last Sync */}
                      {account.lastSyncAt && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Calendar className="w-4 h-4 mr-2" />
                          <span>Last sync: {formatDate(account.lastSyncAt)}</span>
                        </div>
                      )}

                      {/* Selected Account Indicator */}
                      {account.isSelected && (
                        <div className="flex items-center text-sm text-green-600 bg-green-50 p-2 rounded">
                          <Check className="w-4 h-4 mr-2" />
                          <span className="font-medium">Default Account</span>
                        </div>
                      )}

                      {/* Account Actions */}
                      <div className="space-y-2">
                        {!account.isSelected && (
                          <Button
                            onClick={() => selectAccountMutation.mutate(account.id)}
                            disabled={selectAccountMutation.isPending}
                            variant="outline"
                            className="w-full"
                            size="sm"
                          >
                            {selectAccountMutation.isPending ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Setting...
                              </>
                            ) : (
                              <>
                                <Check className="w-4 h-4 mr-2" />
                                Set as Default
                              </>
                            )}
                          </Button>
                        )}
                        
                        <Button
                          onClick={() => handleSync(account.id, 'full_sync')}
                          disabled={isSyncing}
                          className="w-full"
                          size="sm"
                        >
                          {isSyncing ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Syncing...
                            </>
                          ) : (
                            <>
                              <RefreshCw className="w-4 h-4 mr-2" />
                              Full Sync
                            </>
                          )}
                        </Button>
                        
                        <div className="flex space-x-2">
                          <Link href={`/account-setup?adAccountId=${account.id}`} className="flex-1">
                            <Button variant="outline" size="sm" className="w-full">
                              <Settings className="w-4 h-4 mr-2" />
                              Setup
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRemoveAccount(account.id)}
                            className="flex-1"
                            disabled={removeAccountMutation.isPending}
                          >
                            {removeAccountMutation.isPending ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Removing...
                              </>
                            ) : (
                              <>
                                <Trash2 className="w-4 h-4 mr-2" />
                                Remove
                              </>
                            )}
                          </Button>
                        </div>
                        
                        {!isSyncing && (
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleSync(account.id, 'campaigns')}
                              className="flex-1"
                            >
                              Campaigns
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleSync(account.id, 'insights')}
                              className="flex-1"
                            >
                              Insights
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

        {/* Help Section */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Need Help?</CardTitle>
              <CardDescription>
                Common questions about managing ad accounts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-sm text-gray-600">
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">What does Full Sync do?</h4>
                  <p>Full Sync retrieves all campaign data, ad sets, ads, creatives, and performance insights for the selected account.</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">How often should I sync?</h4>
                  <p>We recommend syncing daily for active campaigns. Performance insights are automatically updated every few hours.</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">Why don't I see my ad account?</h4>
                  <p>Make sure you have admin access to the ad account and that it's under the connected Meta Business account.</p>
                </div>
              </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
