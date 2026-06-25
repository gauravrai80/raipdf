"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface DashboardCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: ReactNode;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  className?: string;
}

export function DashboardCard({
  title,
  value,
  description,
  icon,
  trend,
  className,
}: DashboardCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "glass-panel rounded-[20px] p-6 bg-card border border-border shadow-[0_4px_24px_-4px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:shadow-[0_8px_32px_rgba(0,0,0,0.05)] hover:border-primary/10 transition-all duration-300 relative overflow-hidden",
        className
      )}
    >
      <div className="flex justify-between items-start mb-4">
        <span className="text-sm font-medium text-muted-foreground">{title}</span>
        {icon && (
          <div className="p-2 rounded-xl bg-secondary text-muted-foreground border border-border">
            {icon}
          </div>
        )}
      </div>

      <div className="space-y-1">
        <h3 className="text-3xl font-bold text-foreground tracking-tight">{value}</h3>
        {description && (
          <p className="text-xs text-muted-foreground leading-normal">{description}</p>
        )}
      </div>

      {trend && (
        <div className="mt-4 flex items-center gap-1.5">
          <span
            className={cn(
              "text-xs font-semibold px-2 py-0.5 rounded-md",
              trend.isPositive
                ? "bg-green-500/10 text-green-600 dark:text-green-400"
                : "bg-red-500/10 text-red-600 dark:text-red-400"
            )}
          >
            {trend.value}
          </span>
          <span className="text-xs text-muted-foreground">vs last month</span>
        </div>
      )}
    </motion.div>
  );
}
