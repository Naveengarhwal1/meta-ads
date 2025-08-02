import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CopilotChat } from '@/components/copilot/CopilotChat';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bot, Brain } from 'lucide-react';

export function Copilot() {
  const [selectedAdAccount, setSelectedAdAccount] = useState<string>('');
  
  // Fetch ad accounts
  const { data: adAccounts } = useQuery<any[]>({
    queryKey: ['/api/meta/ad-accounts'],
  });

  // Auto-select first ad account
  if (adAccounts && adAccounts.length > 0 && !selectedAdAccount) {
    setSelectedAdAccount(adAccounts[0].id);
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Brain className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">AI Copilot</h1>
          <p className="text-muted-foreground">
            Get instant insights and recommendations for your ad campaigns
          </p>
        </div>
      </div>

      {/* Ad Account Selector */}
      {adAccounts && adAccounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Select Ad Account</CardTitle>
          </CardHeader>
          <CardContent>
            <Select
              value={selectedAdAccount}
              onValueChange={setSelectedAdAccount}
            >
              <SelectTrigger className="w-full max-w-md">
                <SelectValue placeholder="Choose an ad account" />
              </SelectTrigger>
              <SelectContent>
                {adAccounts.map((account: any) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.name} ({account.metaAccountId})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      )}

      {/* Copilot Chat */}
      {selectedAdAccount ? (
        <CopilotChat adAccountId={selectedAdAccount} />
      ) : (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-muted-foreground">
              <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Please select an ad account to start using the AI Copilot</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tips Card */}
      <Card>
        <CardHeader>
          <CardTitle>Tips for Better Results</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              <span>Be specific with your questions - mention campaign names, date ranges, or metrics you're interested in</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              <span>Ask about trends, comparisons, and optimization opportunities</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              <span>The AI can analyze your creative performance, audience insights, and ROI metrics</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              <span>Follow up with clarifying questions if you need more detailed insights</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}