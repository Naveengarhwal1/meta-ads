import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAdAccount } from "@/contexts/AdAccountContext";

export default function DebugAccounts() {
  const { selectedAdAccount, adAccounts, isLoading } = useAdAccount();
  
  const { data: rawData, isLoading: isLoadingRaw, error } = useQuery({
    queryKey: ['/api/meta/ad-accounts'],
  });

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Debug Ad Accounts</h1>
      
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Context Data</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-2">Loading: {isLoading ? 'Yes' : 'No'}</p>
          <p className="mb-2">Selected Account: {selectedAdAccount ? selectedAdAccount.name : 'None'}</p>
          <p className="mb-2">Total Accounts: {adAccounts.length}</p>
          {adAccounts.length > 0 && (
            <div className="mt-4">
              <h3 className="font-semibold mb-2">Accounts List:</h3>
              {adAccounts.map((acc) => (
                <div key={acc.id} className="p-2 border rounded mb-2">
                  <p>ID: {acc.id}</p>
                  <p>Name: {acc.name}</p>
                  <p>Account ID: {acc.accountId}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Raw API Data</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-2">Loading: {isLoadingRaw ? 'Yes' : 'No'}</p>
          <p className="mb-2">Error: {error ? String(error) : 'None'}</p>
          <div className="mt-4">
            <h3 className="font-semibold mb-2">Raw Response:</h3>
            <pre className="p-4 bg-muted rounded overflow-auto max-h-96">
              {JSON.stringify(rawData, null, 2)}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}