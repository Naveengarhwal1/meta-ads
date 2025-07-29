import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, ExternalLink, CheckCircle, XCircle, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function MetaOAuth() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [isConnecting, setIsConnecting] = useState(false);

  // Get existing business accounts
  const { data: businessAccounts = [], isLoading, error } = useQuery({
    queryKey: ["/api/meta/business-accounts"],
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

  // Get Meta auth URL mutation
  const getAuthUrlMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("GET", "/api/meta/auth-url");
      return response.json();
    },
    onSuccess: (data) => {
      setIsConnecting(true);
      window.location.href = data.authUrl;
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
        title: "Connection Failed",
        description: "Failed to initiate Meta connection. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleConnectMeta = () => {
    getAuthUrlMutation.mutate();
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6">
            <div className="text-center">
              <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h1 className="text-xl font-bold text-gray-900 mb-2">Authentication Required</h1>
              <p className="text-gray-600 mb-4">Please sign in to connect your Meta account.</p>
              <Button onClick={() => window.location.href = "/api/login"}>
                Sign In
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <Link href="/">
              <Button variant="ghost" className="mb-4">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Connect Meta Account</h1>
            <p className="text-gray-600">
              Connect your Meta Business account to start analyzing your ad performance and getting AI-powered insights.
            </p>
          </div>

          {/* Existing Accounts */}
          {Array.isArray(businessAccounts) && businessAccounts.length > 0 && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  Connected Accounts
                </CardTitle>
                <CardDescription>
                  Your currently connected Meta business accounts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {businessAccounts.map((account: any) => (
                    <div key={account.id} className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                      <div>
                        <p className="font-medium text-gray-900">{account.businessName}</p>
                        <p className="text-sm text-gray-500">Business ID: {account.businessId}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                          Active
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Connection Card */}
          <Card>
            <CardHeader>
              <CardTitle>Meta Business Account</CardTitle>
              <CardDescription>
                Connect your Meta Business account to access your ad accounts and start syncing data.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Requirements */}
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900">Requirements:</h3>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                    Active Meta Business account
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                    Admin access to ad accounts you want to analyze
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                    Permissions for ads_management and ads_read
                  </li>
                </ul>
              </div>

              {/* Permissions Info */}
              <Alert>
                <AlertDescription>
                  <strong>What we'll access:</strong> We only request read access to your ad campaigns, 
                  ad sets, ads, and performance insights. We never modify your campaigns or spend your budget.
                </AlertDescription>
              </Alert>

              {/* Connection Status */}
              {error && (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>
                    Failed to load account information. Please refresh the page and try again.
                  </AlertDescription>
                </Alert>
              )}

              {/* Connect Button */}
              <div className="flex flex-col space-y-4">
                <Button 
                  onClick={handleConnectMeta}
                  disabled={getAuthUrlMutation.isPending || isConnecting}
                  className="w-full bg-[#1877F2] hover:bg-[#166FE5] text-white"
                  size="lg"
                >
                  {getAuthUrlMutation.isPending || isConnecting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Connect with Meta
                    </>
                  )}
                </Button>
                
                {isConnecting && (
                  <p className="text-sm text-gray-500 text-center">
                    You'll be redirected to Meta to authorize the connection...
                  </p>
                )}
              </div>

              {/* Help Text */}
              <div className="text-sm text-gray-500 space-y-2">
                <p>
                  <strong>Need help?</strong> Make sure you're logged into the correct Meta account 
                  and have administrative access to the business accounts you want to connect.
                </p>
                <p>
                  After connecting, it may take a few minutes to sync your ad account data.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
