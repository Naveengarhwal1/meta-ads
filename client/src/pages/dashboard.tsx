import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/Sidebar";
import StatsOverview from "@/components/StatsOverview";
import ConnectedAccounts from "@/components/ConnectedAccounts";
import SyncStatus from "@/components/SyncStatus";
import RecentInsights from "@/components/RecentInsights";
import TopPerformingCreatives from "@/components/TopPerformingCreatives";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Plus } from "lucide-react";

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
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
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
