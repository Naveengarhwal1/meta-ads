import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Plus, Facebook } from "lucide-react";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  // Handle URL params for Meta connection feedback
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const metaConnected = urlParams.get('meta_connected');
    const metaError = urlParams.get('meta_error');
    const businessName = urlParams.get('business_name');

    if (metaConnected === 'true') {
      toast({
        title: "Meta Account Connected!",
        description: businessName ? `Successfully connected ${decodeURIComponent(businessName)}` : "Your Meta business account has been connected successfully.",
      });
      // Clean up URL
      window.history.replaceState({}, '', '/');
    } else if (metaError === 'true') {
      toast({
        title: "Connection Failed",
        description: "Failed to connect your Meta account. Please try again.",
        variant: "destructive",
      });
      // Clean up URL
      window.history.replaceState({}, '', '/');
    }
  }, [toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Meta Ads Copilot</h1>
            <p className="text-gray-600 mt-2">AI-powered Meta advertising analytics and insights</p>
          </div>
          <div className="flex space-x-4">
            <Link href="/meta-oauth">
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Facebook className="h-4 w-4 mr-2" />
                Connect Meta Account
              </Button>
            </Link>
            <Link href="/ad-accounts">
              <Button variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Manage Ad Accounts
              </Button>
            </Link>
            <Button onClick={() => window.location.href = "/api/logout"} variant="outline">
              Logout
            </Button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Getting Started</h3>
            <p className="text-gray-600 mb-4">Connect your Meta business account to start analyzing your ad performance.</p>
            <Link href="/meta-oauth">
              <Button size="sm">Connect Now</Button>
            </Link>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Ad Accounts</h3>
            <p className="text-gray-600 mb-4">View and manage your connected Meta ad accounts.</p>
            <Link href="/ad-accounts">
              <Button size="sm" variant="outline">View Accounts</Button>
            </Link>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">AI Insights</h3>
            <p className="text-gray-600 mb-4">Get AI-powered recommendations for your campaigns.</p>
            <Button size="sm" variant="outline" disabled>
              Coming Soon
            </Button>
          </div>
        </div>
      </div>
    </div>
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-sm text-gray-500">Monitor your Meta ads performance and get AI-powered insights</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span>System online</span>
              </div>
              
              <Link href="/meta-oauth">
                <Button className="bg-primary hover:bg-primary/90">
                  <Plus className="w-4 h-4 mr-2" />
                  Connect Meta Account
                </Button>
              </Link>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-6">
          <StatsOverview />
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <ConnectedAccounts />
            <SyncStatus />
          </div>

          <RecentInsights />
          
          <TopPerformingCreatives />
        </main>
      </div>
    </div>
  );
}
