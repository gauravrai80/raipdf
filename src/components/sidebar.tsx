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
    color: "text-sky-500",
  },
  {
    label: "All Tools",
    icon: FileText,
    href: "/tools",
    color: "text-violet-500",
  },
  {
    label: "History",
    icon: History,
    href: "/dashboard/history",
    color: "text-pink-500",
  },
  {
    label: "Billing",
    icon: CreditCard,
    href: "/dashboard/billing",
    color: "text-emerald-500",
  },
  {
    label: "Settings",
    icon: Settings,
    href: "/dashboard/settings",
    color: "text-gray-500",
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div 
      className={cn(
        "relative space-y-4 py-4 flex flex-col h-full bg-[var(--glass-bg)] border-r border-[var(--glass-border)] hidden md:flex transition-all duration-300 ease-in-out",
        isCollapsed ? "w-20" : "w-64"
      )}
    >
      <div className="absolute -right-3 top-6 z-10">
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="bg-primary text-primary-foreground p-1 rounded-full shadow-md hover:scale-110 transition-transform"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <div className={cn("flex items-center h-16 border-b border-white/10 mb-4", isCollapsed ? "justify-center px-0" : "px-6")}>
        {isCollapsed ? (
          <Logo variant="icon" size="sm" />
        ) : (
          <Logo variant="auto" size="sm" />
        )}
      </div>

      <div className="px-3 py-2 flex-1 overflow-y-auto">
        <div className="space-y-1">
          {routes.map((route) => (
            <Link
              key={route.href}
              href={route.href}
              className={cn(
                "text-sm group flex p-3 w-full justify-start font-medium cursor-pointer hover:text-foreground hover:bg-white/10 rounded-lg transition-all",
                pathname === route.href ? "text-foreground bg-white/10 shadow-[0_0_10px_rgba(255,255,255,0.05)]" : "text-muted-foreground"
              )}
            >
              <div className="flex items-center flex-1">
                <route.icon className={cn("h-5 w-5", route.color, isCollapsed ? "mr-0" : "mr-3")} />
                {!isCollapsed && <span>{route.label}</span>}
              </div>
            </Link>
          ))}
        </div>
      </div>
      {!isCollapsed && (
        <div className="px-6 py-4">
          <div className="glass-panel p-4 rounded-xl border border-[var(--neon-blue)]/30 bg-gradient-to-br from-[var(--neon-blue)]/5 to-transparent relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-24 h-24 bg-[var(--neon-blue)]/20 blur-xl rounded-full" />
            <h3 className="font-bold text-sm mb-1">Upgrade to Pro</h3>
            <p className="text-xs text-muted-foreground mb-3">Get unlimited access to all tools.</p>
            <Link href="/pricing" className="block text-center text-xs font-semibold bg-[var(--neon-blue)] text-white py-2 rounded-md hover:bg-[var(--neon-blue)]/90 transition-colors shadow-[0_0_10px_rgba(14,165,233,0.3)]">
              Upgrade
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
