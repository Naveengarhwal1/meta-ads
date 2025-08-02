import { Link, useLocation } from "wouter";
import {
  ChevronDown,
  ChevronRight,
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
  Sparkles
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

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

export function Sidebar() {
  const [location] = useLocation();
  const [expandedItems, setExpandedItems] = useState<string[]>(["Creatives", "Reports", "Image AI Insights"]);
  const { toast } = useToast();

  const toggleExpanded = (label: string) => {
    setExpandedItems(prev =>
      prev.includes(label)
        ? prev.filter(item => item !== label)
        : [...prev, label]
    );
  };

  const isActive = (href?: string) => {
    if (!href) return false;
    return location === href || location.startsWith(href + "/");
  };

  const renderNavItem = (item: NavItem, depth = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.label);
    const Icon = item.icon;

    if (hasChildren) {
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
    <div className="flex h-full w-64 flex-col bg-card border-r">
      {/* Logo */}
      <div className="flex h-16 items-center px-6 border-b">
        <h1 className="text-xl font-bold">Aura AI</h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
        {navigation.map(item => renderNavItem(item))}
      </nav>

      {/* Add Report Button */}
      <div className="p-4 border-t">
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
      </div>
    </div>
  );
}