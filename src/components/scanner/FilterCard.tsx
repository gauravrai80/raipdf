"use client";

import { cn } from "@/lib/utils";

interface FilterCardProps {
  id: string;
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}

export function FilterCard({ id, label, icon, isActive, onClick }: FilterCardProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center gap-2 p-3 rounded-xl border transition-all duration-200 cursor-pointer active:scale-95 text-center select-none w-full",
        isActive
          ? "bg-primary/5 border-primary text-primary dark:bg-primary/10 shadow-[0_0_15px_rgba(183,0,17,0.05)]"
          : "bg-card border-border hover:border-primary/50 text-muted-foreground hover:text-foreground"
      )}
    >
      <div className={cn("transition-transform duration-250", isActive ? "scale-105" : "")}>
        {icon}
      </div>
      <span className="text-xs font-semibold tracking-wide truncate max-w-full">
        {label}
      </span>
    </button>
  );
}
