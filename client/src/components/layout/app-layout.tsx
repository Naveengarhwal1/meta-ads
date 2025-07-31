import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Settings,
  HelpCircle,
  LogOut,
  Zap,
  Link as LinkIcon,
  Activity,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
} from 'lucide-react';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  if (!isAuthenticated) {
    return <>{children}</>;
  }

  const navigation = [
    {
      name: 'Dashboard',
      href: '/',
      icon: <LayoutDashboard className="h-4 w-4" />,
      active: location === '/',
    },
    {
      name: 'Ad Accounts',
      href: '/ad-accounts',
      icon: <Users className="h-4 w-4" />,
      active: location === '/ad-accounts',
    },
    {
      name: 'Analytics',
      href: '/analytics',
      icon: <BarChart3 className="h-4 w-4" />,
      active: location === '/analytics',
      badge: 'Soon',
    },
    {
      name: 'Creatives',
      href: '/creatives',
      icon: <ImageIcon className="h-4 w-4" />,
      active: location === '/creatives',
    },
    {
      name: 'Creative Insights',
      href: '/insights',
      icon: <TrendingUp className="h-4 w-4" />,
      active: location === '/insights',
      badge: 'Soon',
    },
  ];

  const secondaryNavigation = [
    {
      name: 'Connections',
      href: '/meta-oauth',
      icon: <LinkIcon className="h-4 w-4" />,
      active: location === '/meta-oauth',
    },
    {
      name: 'Settings',
      href: '/settings',
      icon: <Settings className="h-4 w-4" />,
      active: location === '/settings',
      badge: 'Soon',
    },
    {
      name: 'Help & Support',
      href: '/help',
      icon: <HelpCircle className="h-4 w-4" />,
      active: location === '/help',
      badge: 'Soon',
    },
  ];

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div
        className={cn(
          'relative flex h-full min-h-screen flex-col border-r bg-background transition-all duration-300',
          collapsed ? 'w-16' : 'w-64'
        )}
      >
        {/* Toggle Button */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute -right-3 top-16 z-20 h-6 w-6 rounded-full border bg-background shadow-md"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? (
            <ChevronRight className="h-3 w-3" />
          ) : (
            <ChevronLeft className="h-3 w-3" />
          )}
        </Button>
        
        {/* Header */}
        <div className="flex h-16 items-center px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 text-white">
              <Zap className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="text-sm font-semibold">Meta Ads Copilot</span>
                <span className="text-xs text-muted-foreground">AI-Powered Insights</span>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-auto py-2">
          <nav className="space-y-1 px-2">
            {navigation.map((item) => (
              <a key={item.name} href={item.href} className="block">
                <div
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    'hover:bg-accent hover:text-accent-foreground',
                    item.active 
                      ? 'bg-accent text-accent-foreground' 
                      : 'text-muted-foreground',
                    collapsed && 'justify-center px-2'
                  )}
                >
                  {item.icon && (
                    <div className="flex h-4 w-4 shrink-0 items-center justify-center">
                      {item.icon}
                    </div>
                  )}
                  {!collapsed && (
                    <div className="flex items-center justify-between w-full">
                      <span>{item.name}</span>
                      {item.badge && (
                        <Badge variant="secondary" className="text-xs">
                          {item.badge}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </a>
            ))}
          </nav>

          <Separator className="my-2" />

          <nav className="space-y-1 px-2">
            {secondaryNavigation.map((item) => (
              <a key={item.name} href={item.href} className="block">
                <div
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    'hover:bg-accent hover:text-accent-foreground',
                    item.active 
                      ? 'bg-accent text-accent-foreground' 
                      : 'text-muted-foreground',
                    collapsed && 'justify-center px-2'
                  )}
                >
                  {item.icon && (
                    <div className="flex h-4 w-4 shrink-0 items-center justify-center">
                      {item.icon}
                    </div>
                  )}
                  {!collapsed && (
                    <div className="flex items-center justify-between w-full">
                      <span>{item.name}</span>
                      {item.badge && (
                        <Badge variant="outline" className="text-xs">
                          {item.badge}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </a>
            ))}
          </nav>
        </div>

        {/* User Profile */}
        <div className="mt-auto p-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className={`w-full justify-start gap-2 ${collapsed ? 'px-2' : 'px-3'}`}
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={(user as any)?.profileImageUrl || ''} />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                    {(user as any)?.email?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                {!collapsed && (
                  <div className="flex flex-col items-start text-left min-w-0">
                    <span className="text-sm font-medium truncate max-w-[120px]">
                      {(user as any)?.firstName && (user as any)?.lastName 
                        ? `${(user as any).firstName} ${(user as any).lastName}`
                        : (user as any)?.email?.split('@')[0] || 'User'
                      }
                    </span>
                    <span className="text-xs text-muted-foreground truncate max-w-[120px]">
                      {(user as any)?.email || 'user@example.com'}
                    </span>
                  </div>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <Settings className="mr-2 h-4 w-4" />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <HelpCircle className="mr-2 h-4 w-4" />
                <span>Support</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                className="text-red-600"
                onClick={() => window.location.href = '/api/logout'}
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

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