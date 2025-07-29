import React, { createContext, useContext, useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface SidebarContextValue {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

const SidebarContext = createContext<SidebarContextValue | undefined>(undefined);

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
}

interface SidebarProps {
  children: React.ReactNode;
  className?: string;
  defaultCollapsed?: boolean;
}

export function Sidebar({ children, className, defaultCollapsed = false }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  return (
    <SidebarContext.Provider value={{ collapsed, setCollapsed }}>
      <div
        className={cn(
          'relative flex h-full min-h-screen flex-col border-r bg-background transition-all duration-300',
          collapsed ? 'w-16' : 'w-64',
          className
        )}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

interface SidebarHeaderProps {
  children: React.ReactNode;
  className?: string;
}

export function SidebarHeader({ children, className }: SidebarHeaderProps) {
  return (
    <div className={cn('flex h-16 items-center px-4', className)}>
      {children}
    </div>
  );
}

interface SidebarContentProps {
  children: React.ReactNode;
  className?: string;
}

export function SidebarContent({ children, className }: SidebarContentProps) {
  return (
    <div className={cn('flex-1 overflow-auto py-2', className)}>
      {children}
    </div>
  );
}

interface SidebarFooterProps {
  children: React.ReactNode;
  className?: string;
}

export function SidebarFooter({ children, className }: SidebarFooterProps) {
  return (
    <div className={cn('mt-auto p-4', className)}>
      {children}
    </div>
  );
}

interface SidebarToggleProps {
  className?: string;
}

export function SidebarToggle({ className }: SidebarToggleProps) {
  const { collapsed, setCollapsed } = useSidebar();

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        'absolute -right-3 top-16 z-20 h-6 w-6 rounded-full border bg-background shadow-md',
        className
      )}
      onClick={() => setCollapsed(!collapsed)}
    >
      {collapsed ? (
        <ChevronRight className="h-3 w-3" />
      ) : (
        <ChevronLeft className="h-3 w-3" />
      )}
    </Button>
  );
}

interface SidebarNavProps {
  children: React.ReactNode;
  className?: string;
}

export function SidebarNav({ children, className }: SidebarNavProps) {
  return (
    <nav className={cn('space-y-1 px-2', className)}>
      {children}
    </nav>
  );
}

interface SidebarNavItemProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  href?: string;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}

export function SidebarNavItem({ 
  children, 
  icon, 
  href, 
  active = false, 
  onClick, 
  className 
}: SidebarNavItemProps) {
  const { collapsed } = useSidebar();

  const content = (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
        'hover:bg-accent hover:text-accent-foreground',
        active 
          ? 'bg-accent text-accent-foreground' 
          : 'text-muted-foreground',
        collapsed && 'justify-center px-2',
        className
      )}
      onClick={onClick}
    >
      {icon && (
        <div className="flex h-4 w-4 shrink-0 items-center justify-center">
          {icon}
        </div>
      )}
      {!collapsed && (
        <span className="truncate">{children}</span>
      )}
    </div>
  );

  if (href) {
    return (
      <a href={href} className="block">
        {content}
      </a>
    );
  }

  return (
    <button className="w-full text-left">
      {content}
    </button>
  );
}

export function SidebarSeparator() {
  return <Separator className="my-2" />;
}