import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Video, Filter, Download, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function VideoCreatives() {
  const [filterOpen, setFilterOpen] = useState(false);

  return (
    <div className="h-full bg-background">
      <div className="border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Video className="h-6 w-6" />
              Video Creatives
            </h1>
            <p className="text-muted-foreground">
              Manage and analyze your video creatives
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {/* Mock video creative cards */}
          {[1, 2, 3, 4, 5, 6, 7, 8].map((id) => (
            <Card key={id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className="aspect-video bg-muted flex items-center justify-center relative group">
                <Video className="h-12 w-12 text-muted-foreground" />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Play className="h-8 w-8 text-white" />
                </div>
                <Badge className="absolute top-2 right-2 text-xs">
                  0:{15 + id}s
                </Badge>
              </div>
              <CardContent className="p-4">
                <h3 className="font-medium text-sm mb-1">Video Creative {id}</h3>
                <p className="text-xs text-muted-foreground mb-3">
                  Last updated {id} days ago
                </p>
                <div className="flex gap-2 flex-wrap">
                  <Badge variant="secondary" className="text-xs">
                    Active
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {id + 1} Campaigns
                  </Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-muted-foreground">Views</p>
                    <p className="font-medium">{(id * 12.5).toFixed(1)}K</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Completion</p>
                    <p className="font-medium">{(25 + id * 5)}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}