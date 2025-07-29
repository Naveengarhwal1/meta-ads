import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Database, 
  Image, 
  BarChart3, 
  CheckCircle, 
  Clock, 
  RefreshCw,
  AlertCircle
} from "lucide-react";

export default function SyncStatus() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  const { data: syncJobs, isLoading } = useQuery({
    queryKey: ["/api/sync-jobs"],
    enabled: isAuthenticated,
    refetchInterval: 5000, // Refresh every 5 seconds for real-time updates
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

  const getJobIcon = (jobType: string) => {
    switch (jobType) {
      case 'campaigns':
      case 'full_sync':
        return Database;
      case 'creatives':
        return Image;
      case 'insights':
        return BarChart3;
      default:
        return Database;
    }
  };

  const getJobLabel = (jobType: string) => {
    switch (jobType) {
      case 'campaigns':
        return "Campaign Data";
      case 'creatives':
        return "Creative Assets";
      case 'insights':
        return "Performance Insights";
      case 'full_sync':
        return "Full Sync";
      default:
        return jobType;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return CheckCircle;
      case 'failed':
        return AlertCircle;
      case 'running':
      case 'pending':
        return Clock;
      default:
        return Clock;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return "text-green-600 bg-green-100";
      case 'failed':
        return "text-red-600 bg-red-100";
      case 'running':
        return "text-blue-600 bg-blue-100";
      case 'pending':
        return "text-yellow-600 bg-yellow-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  // Get recent jobs (last 5)
  const recentJobs = syncJobs?.slice(0, 5) || [];
  const activeJobs = recentJobs.filter((job: any) => job.status === 'running' || job.status === 'pending');

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6">
        <CardTitle className="text-lg font-semibold">Data Synchronization</CardTitle>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => window.location.reload()}
        >
          <RefreshCw className="w-4 h-4 mr-1" />
          Refresh
        </Button>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {isLoading && (
          <>
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Skeleton className="w-8 h-8 rounded-lg" />
                  <div>
                    <Skeleton className="h-4 w-24 mb-1" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <Skeleton className="h-5 w-5 rounded-full" />
              </div>
            ))}
          </>
        )}

        {!isLoading && recentJobs.length === 0 && (
          <div className="text-center py-8">
            <Database className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <h3 className="text-sm font-medium text-gray-900 mb-1">No Sync Jobs</h3>
            <p className="text-sm text-gray-500">
              Sync jobs will appear here when you connect ad accounts
            </p>
          </div>
        )}

        {!isLoading && recentJobs.length > 0 && (
          <>
            {recentJobs.map((job: any) => {
              const JobIcon = getJobIcon(job.jobType);
              const StatusIcon = getStatusIcon(job.status);
              const isActive = job.status === 'running' || job.status === 'pending';
              
              return (
                <div key={job.id} className={`flex items-center justify-between p-3 rounded-lg ${
                  job.status === 'completed' ? 'bg-green-50' : 
                  job.status === 'failed' ? 'bg-red-50' :
                  job.status === 'running' ? 'bg-blue-50' : 'bg-yellow-50'
                }`}>
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      job.status === 'completed' ? 'bg-green-100' : 
                      job.status === 'failed' ? 'bg-red-100' :
                      job.status === 'running' ? 'bg-blue-100' : 'bg-yellow-100'
                    }`}>
                      <JobIcon className={`w-4 h-4 ${
                        job.status === 'completed' ? 'text-green-600' : 
                        job.status === 'failed' ? 'text-red-600' :
                        job.status === 'running' ? 'text-blue-600' : 'text-yellow-600'
                      }`} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {getJobLabel(job.jobType)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {job.completedAt 
                          ? formatTimeAgo(job.completedAt)
                          : job.startedAt 
                          ? `Started ${formatTimeAgo(job.startedAt)}`
                          : formatTimeAgo(job.createdAt)
                        }
                        {job.recordsProcessed > 0 && ` · ${job.recordsProcessed} records`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    {isActive ? (
                      <div className="animate-spin">
                        <RefreshCw className="w-4 h-4 text-blue-500" />
                      </div>
                    ) : (
                      <StatusIcon className={`w-4 h-4 ${
                        job.status === 'completed' ? 'text-green-500' : 
                        job.status === 'failed' ? 'text-red-500' : 'text-gray-500'
                      }`} />
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* Sync Schedule Info */}
        {!isLoading && (
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="text-sm font-medium text-gray-900 mb-2">Auto Sync Schedule</h4>
            <div className="space-y-1 text-sm text-gray-600">
              <div className="flex items-center justify-between">
                <span>Campaign data</span>
                <Badge variant="outline" className="text-xs">Every 15 min</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Creative analysis</span>
                <Badge variant="outline" className="text-xs">Hourly</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Performance insights</span>
                <Badge variant="outline" className="text-xs">Every 30 min</Badge>
              </div>
            </div>
            
            {activeJobs.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-200">
                <p className="text-xs text-blue-600 font-medium">
                  {activeJobs.length} sync job{activeJobs.length > 1 ? 's' : ''} currently running
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
