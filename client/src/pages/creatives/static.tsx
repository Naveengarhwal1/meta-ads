import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Image, Filter, Download, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAdAccount } from "@/contexts/AdAccountContext";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import SimpleExportDialog from "@/components/SimpleExportDialog";

interface Creative {
  id: string;
  adAccountId: string;
  name?: string;
  title?: string;
  body?: string;
  imageUrl?: string;
  videoUrl?: string;
  callToActionType?: string;
  linkUrl?: string;
  createdTime?: string;
  status?: string;
  effectiveStatus?: string;
}

export default function StaticCreatives() {
  const { selectedAdAccount } = useAdAccount();
  const [filterOpen, setFilterOpen] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);

  const { data: creatives = [], isLoading, error } = useQuery<Creative[]>({
    queryKey: ['/api/creatives', selectedAdAccount?.id],
    enabled: !!selectedAdAccount,
  });

  // Filter for static (image) creatives only
  const staticCreatives = creatives.filter(c => c.imageUrl && !c.videoUrl);

  if (!selectedAdAccount) {
    return (
      <div className="h-full bg-background p-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Please select an ad account from the header to view creatives.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full bg-background p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load creatives. Please try again later.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="h-full bg-background">
      <div className="border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Image className="h-6 w-6" />
              Static Creatives
            </h1>
            <p className="text-muted-foreground">
              Manage and analyze your image creatives
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setFilterOpen(!filterOpen)}>
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
            <Button variant="outline" size="sm" onClick={() => setExportDialogOpen(true)}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </div>

      <div className="p-6">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[...Array(8)].map((_, idx) => (
              <Card key={idx} className="overflow-hidden">
                <Skeleton className="aspect-video" />
                <CardContent className="p-4">
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-3 w-1/2 mb-3" />
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : staticCreatives.length === 0 ? (
          <div className="text-center py-12">
            <Image className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No static creatives found.</p>
            <p className="text-sm text-muted-foreground mt-2">
              Sync your ad account to import creatives.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {staticCreatives.map((creative) => (
              <Card key={creative.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-video bg-muted flex items-center justify-center">
                  {creative.imageUrl ? (
                    <img 
                      src={creative.imageUrl} 
                      alt={creative.name || 'Creative'} 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        e.currentTarget.nextElementSibling?.classList.remove('hidden');
                      }}
                    />
                  ) : null}
                  <Image className="h-12 w-12 text-muted-foreground hidden" />
                </div>
                <CardContent className="p-4">
                  <h3 className="font-medium text-sm mb-1 truncate">
                    {creative.name || creative.title || 'Untitled Creative'}
                  </h3>
                  <p className="text-xs text-muted-foreground mb-3">
                    {creative.createdTime ? 
                      `Created ${format(new Date(creative.createdTime), 'MMM d, yyyy')}` : 
                      'Date unknown'}
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    <Badge 
                      variant={creative.effectiveStatus === 'ACTIVE' ? 'secondary' : 'outline'} 
                      className="text-xs"
                    >
                      {creative.effectiveStatus || creative.status || 'Unknown'}
                    </Badge>
                    {creative.callToActionType && (
                      <Badge variant="outline" className="text-xs">
                        {creative.callToActionType}
                      </Badge>
                    )}
                  </div>
                  {creative.body && (
                    <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
                      {creative.body}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <SimpleExportDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        dataType="creatives"
        filters={{ type: 'static', adAccountId: selectedAdAccount?.id }}
      />
    </div>
  );
}