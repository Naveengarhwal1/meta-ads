import { Link, useLocation } from "wouter";
import {
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  FileText,
  Video,
  Image,
  Plus,
  BarChart3,
  Target,
  MessageSquare,
  Palette,
  Users,
  Home,
  Sparkles,
  Menu,
  Brain
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface NavItem {
  label: string;
  href?: string;
  icon?: any;
  children?: NavItem[];
}

const navigation: NavItem[] = [
  {
    label: "Dashboard",
    icon: Home,
    href: "/"
  },
  {
    label: "AI Copilot",
    icon: Brain,
    href: "/copilot"
  },
  {
    label: "Creatives",
    icon: Sparkles,
    children: [
      {
        label: "All Creatives",
        href: "/creatives",
        icon: Sparkles
      },
      {
        label: "Static Creatives",
        href: "/creatives/static",
        icon: Image
      },
      {
        label: "Video Creatives",
        href: "/creatives/video",
        icon: Video
      }
    ]
  },
  {
    label: "Reports",
    icon: BarChart3,
    children: [
      {
        label: "Fatigue",
        href: "/fatigue"
      },
      {
        label: "Fixer",
        href: "/fixer"
      }
    ]
  },
  {
    label: "Image AI Insights",
    icon: Image,
    children: [
      {
        label: "Visual Theme & Mood",
        href: "/insights/image/visual-theme",
        icon: Palette
      },
      {
        label: "Core Message/Value Props",
        href: "/insights/image/core-message",
        icon: MessageSquare
      },
      {
        label: "Key Visual Elements",
        href: "/insights/image/key-elements",
        icon: Target
      },
      {
        label: "Content Structure",
        href: "/insights/image/content-structure",
        icon: FileText
      },
      {
        label: "Primary Target Audience",
        href: "/insights/image/target-audience",
        icon: Users
      }
    ]
  },
  {
    label: "Video AI Insights",
    icon: Video,
    href: "/insights/video"
  }
];

interface SidebarEnhancedProps {
  isCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

export function SidebarEnhanced({ 
  isCollapsed: controlledCollapsed, 
  onCollapsedChange 
}: SidebarEnhancedProps) {
  const [location] = useLocation();
  const [expandedItems, setExpandedItems] = useState<string[]>(["Creatives", "Reports", "Image AI Insights"]);
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const { toast } = useToast();

  // Use controlled state if provided, otherwise use internal state
  const isCollapsed = controlledCollapsed !== undefined ? controlledCollapsed : internalCollapsed;
  const setIsCollapsed = (value: boolean) => {
    if (onCollapsedChange) {
      onCollapsedChange(value);
    } else {
      setInternalCollapsed(value);
    }
  };

  const toggleExpanded = (label: string) => {
    if (!isCollapsed) {
      setExpandedItems(prev =>
        prev.includes(label)
          ? prev.filter(item => item !== label)
          : [...prev, label]
      );
    }
  };

  const isActive = (href?: string) => {
    if (!href) return false;
    return location === href || location.startsWith(href + "/");
  };

  const renderNavItem = (item: NavItem, depth = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.label) && !isCollapsed;
    const Icon = item.icon;

    if (hasChildren) {
      if (isCollapsed) {
        // When collapsed, show only the parent icon with a tooltip
        return (
          <Tooltip key={item.label}>
            <TooltipTrigger asChild>
              <button
                onClick={() => {
                  // Expand sidebar when clicking on a parent item while collapsed
                  setIsCollapsed(false);
                  toggleExpanded(item.label);
                }}
                className={cn(
                  "w-full flex items-center justify-center p-3 rounded-md hover:bg-accent/50 transition-colors",
                  "relative group"
                )}
              >
                {Icon && <Icon className="h-5 w-5" />}
                <ChevronRight className="h-3 w-3 absolute right-1 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>{item.label}</p>
            </TooltipContent>
          </Tooltip>
        );
      }

      return (
        <div key={item.label}>
          <button
            onClick={() => toggleExpanded(item.label)}
            className={cn(
              "w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md hover:bg-accent/50 transition-colors",
              depth > 0 && "ml-4"
            )}
          >
            <div className="flex items-center gap-2">
              {Icon && <Icon className="h-4 w-4" />}
              <span>{item.label}</span>
            </div>
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
          {isExpanded && (
            <div className="mt-1">
              {item.children?.map(child => renderNavItem(child, depth + 1))}
            </div>
          )}
        </div>
      );
    }

    // For items without children
    if (isCollapsed) {
      return (
        <Tooltip key={item.label}>
          <TooltipTrigger asChild>
            <Link href={item.href!}>
              <div
                className={cn(
                  "flex items-center justify-center p-3 rounded-md transition-colors cursor-pointer",
                  isActive(item.href) 
                    ? "bg-primary text-primary-foreground" 
                    : "hover:bg-accent/50"
                )}
              >
                {Icon && <Icon className="h-5 w-5" />}
              </div>
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p>{item.label}</p>
          </TooltipContent>
        </Tooltip>
      );
    }

    return (
      <Link key={item.label} href={item.href!}>
        <div
          className={cn(
            "flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer",
            isActive(item.href) 
              ? "bg-primary text-primary-foreground" 
              : "hover:bg-accent/50",
            depth > 0 && "ml-6"
          )}
        >
          {Icon && <Icon className="h-4 w-4" />}
          <span>{item.label}</span>
        </div>
      </Link>
    );
  };

  return (
    <div className={cn(
      "flex h-full flex-col bg-sidebar border-r transition-all duration-300",
      isCollapsed ? "w-16" : "w-64"
    )}>
      {/* Logo and Collapse Toggle */}
      <div className="flex h-16 items-center px-4 border-b justify-between">
        {!isCollapsed && <h1 className="text-xl font-bold">Aura AI</h1>}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="h-8 w-8"
        >
          {isCollapsed ? <Menu className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className={cn(
        "flex-1 space-y-1 p-2 overflow-y-auto",
        isCollapsed ? "px-2" : "px-4"
      )}>
        {navigation.map(item => renderNavItem(item))}
      </nav>

      {/* Add Report Button */}
      <div className={cn("p-2 border-t", isCollapsed ? "px-2" : "p-4")}>
        {isCollapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                className="w-full" 
                variant="outline"
                size="icon"
                onClick={() => {
                  toast({
                    title: "Report Builder",
                    description: "Custom report creation is coming soon. Use the existing reports in the meantime.",
                  });
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Add Report</p>
            </TooltipContent>
          </Tooltip>
        ) : (
          <Button 
            className="w-full" 
            variant="outline"
            onClick={() => {
              toast({
                title: "Report Builder",
                description: "Custom report creation is coming soon. Use the existing reports in the meantime.",
              });
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Report
          </Button>
        )}
      </div>
    </div>
  );
}