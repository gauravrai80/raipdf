"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { AppButton } from "./AppButton";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  showBackButton?: boolean;
  backHref?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  showBackButton = false,
  backHref,
  icon,
  actions,
  className,
}: PageHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  return (
    <div
      className={cn(
        "w-full flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-border mb-8 animate-fade-in",
        className
      )}
    >
      <div className="flex items-start gap-4">
        {showBackButton && (
          <AppButton
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className="rounded-full shrink-0 border border-border bg-card/50"
            title="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </AppButton>
        )}

        <div className="flex items-center gap-3.5">
          {icon && (
            <div className="p-3 bg-primary/10 text-primary border border-primary/10 rounded-2xl shrink-0">
              {icon}
            </div>
          )}
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">{title}</h1>
            {description && (
              <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">{description}</p>
            )}
          </div>
        </div>
      </div>

      {actions && <div className="flex items-center gap-3 shrink-0">{actions}</div>}
    </div>
  );
}
