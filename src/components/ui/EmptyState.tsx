"use client";

import { ReactNode } from "react";
import { AppButton } from "./AppButton";
import { FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  title = "No files found",
  description = "Get started by uploading a new PDF document or running a tool.",
  icon = <FolderOpen className="w-12 h-12 text-muted-foreground/60" />,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center p-8 md:p-12 rounded-[20px] border border-dashed border-border bg-card/50",
        className
      )}
    >
      <div className="p-4 bg-secondary rounded-2xl border border-border mb-4 text-muted-foreground">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-6 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <AppButton onClick={onAction}>
          {actionLabel}
        </AppButton>
      )}
    </div>
  );
}
