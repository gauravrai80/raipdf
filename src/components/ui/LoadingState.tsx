"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  label?: string;
  className?: string;
}

export function LoadingState({
  label = "Processing your document...",
  className,
}: LoadingStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center p-12 w-full",
        className
      )}
    >
      <div className="relative flex items-center justify-center mb-4">
        <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
        <Loader2 className="absolute w-6 h-6 text-primary animate-pulse" />
      </div>
      <p className="text-sm font-medium text-foreground animate-pulse font-sans">
        {label}
      </p>
      <p className="text-xs text-muted-foreground mt-1.5 font-mono">
        This may take a moment depending on the file size.
      </p>
    </div>
  );
}
