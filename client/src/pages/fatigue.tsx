import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity } from "lucide-react";

export default function Fatigue() {
  return (
    <div className="h-full bg-background p-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Activity className="h-8 w-8" />
            Creative Fatigue Analysis
          </h1>
          <p className="text-muted-foreground mt-2">
            Identify creatives that are experiencing performance decline
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Coming Soon</CardTitle>
            <CardDescription>
              This feature will help you identify when your creative assets are experiencing fatigue
              and need to be refreshed or replaced.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Creative fatigue analysis will include:
            </p>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li>• Performance trend analysis over time</li>
              <li>• Engagement rate decline detection</li>
              <li>• Frequency capping recommendations</li>
              <li>• Creative refresh suggestions</li>
              <li>• Automated fatigue alerts</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}