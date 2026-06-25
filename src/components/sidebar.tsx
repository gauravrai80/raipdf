"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  History, 
  Settings, 
  CreditCard,
  FileText,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { useState } from "react";
import { Logo } from "./logo";

const routes = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard",
  },
  {
    label: "All Tools",
    icon: FileText,
    href: "/tools",
  },
  {
    label: "History",
    icon: History,
    href: "/dashboard/history",
  },
  {
    label: "Billing",
    icon: CreditCard,
    href: "/dashboard/billing",
  },
  {
    label: "Settings",
    icon: Settings,
    href: "/dashboard/settings",
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div 
      className={cn(
        "relative space-y-4 py-6 flex flex-col h-full bg-card border-r border-border hidden md:flex transition-all duration-300 ease-in-out",
        isCollapsed ? "w-20" : "w-64"
      )}
    >
      <div className="absolute -right-3 top-6 z-10">
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="bg-primary text-primary-foreground p-1.5 rounded-full shadow-md hover:scale-110 active:scale-95 transition-all"
        >
          {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </div>

      <div className={cn("flex items-center h-12 border-b border-border pb-4 mb-4", isCollapsed ? "justify-center px-0" : "px-6")}>
        {isCollapsed ? (
          <Logo variant="icon" size="sm" />
        ) : (
          <Logo variant="auto" size="sm" />
        )}
      </div>

      <div className="px-3 py-2 flex-1 overflow-y-auto">
        <div className="space-y-1">
          {routes.map((route) => {
            const isActive = pathname === route.href;
            return (
              <Link
                key={route.href}
                href={route.href}
                className={cn(
                  "text-sm group flex p-3 w-full justify-start font-medium cursor-pointer rounded-xl transition-all duration-200",
                  isActive 
                    ? "text-primary bg-primary/10 font-semibold" 
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
              >
                <div className="flex items-center flex-1">
                  <route.icon className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground", isCollapsed ? "mr-0" : "mr-3")} />
                  {!isCollapsed && <span>{route.label}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
      {!isCollapsed && (
        <div className="px-6 py-4">
          <div className="glass-panel p-5 rounded-2xl border border-primary/20 bg-primary/5 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-24 h-24 bg-primary/10 blur-xl rounded-full" />
            <h3 className="font-semibold text-sm mb-1 text-foreground">Upgrade to Pro</h3>
            <p className="text-xs text-muted-foreground mb-4 leading-normal">Get unlimited access to all tools.</p>
            <Link href="/pricing" className="block text-center text-xs font-semibold bg-primary text-primary-foreground py-2.5 rounded-lg hover:bg-primary/95 transition-all shadow-sm">
              Upgrade Now
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
