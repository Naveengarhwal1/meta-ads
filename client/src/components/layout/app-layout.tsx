import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/hooks/useAuth';
import { useAdAccount } from '@/contexts/AdAccountContext';
import { SidebarEnhanced } from './sidebar-enhanced';
import { Badge } from '@/components/ui/badge';
import { Activity, Building2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();
  const { isAuthenticated } = useAuth();
  const { selectedAdAccount, setSelectedAdAccount, adAccounts, isLoading } = useAdAccount();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (!isAuthenticated) {
    return <>{children}</>;
  }

  // Pages that should not show the sidebar
  const noSidebarPages = ['/login', '/privacy-policy', '/terms-of-service', '/meta-oauth'];
  const showSidebar = !noSidebarPages.includes(location);



  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      {showSidebar && <SidebarEnhanced isCollapsed={sidebarCollapsed} onCollapsedChange={setSidebarCollapsed} />}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Top Bar */}
        <header className="flex h-16 items-center justify-between border-b bg-background px-6">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-green-500" />
              <span className="text-sm text-muted-foreground">
                System Status: All services operational
              </span>
            </div>
          </div>
          
          {/* Ad Account Selector */}
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            {isLoading ? (
              <span className="text-sm text-muted-foreground">Loading accounts...</span>
            ) : adAccounts.length > 0 ? (
              <Select
                value={selectedAdAccount?.id || ""}
                onValueChange={(value) => {
                  const account = adAccounts.find(acc => acc.id === value);
                  if (account) {
                    setSelectedAdAccount(account);
                  }
                }}
              >
                <SelectTrigger className="w-[250px]">
                  <SelectValue placeholder="Select an ad account" />
                </SelectTrigger>
                <SelectContent>
                  {adAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.name || account.accountName || 'Unnamed Account'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <span className="text-sm text-muted-foreground">No ad accounts found</span>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              Free Plan
            </Badge>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto bg-muted/10">
          {children}
        </main>
      </div>
    </div>
  );
}