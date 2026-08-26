import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SharedToolLayoutProps {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: "blue" | "purple" | "green" | "orange" | "red" | "yellow";
  backHref?: string;
  maxWidth?: "4xl" | "7xl";
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const colorMap = {
  blue: "text-blue-500 bg-blue-500/10 border-blue-500/20 dark:bg-blue-500/5",
  purple: "text-purple-500 bg-purple-500/10 border-purple-500/20 dark:bg-purple-500/5",
  green: "text-green-500 bg-green-500/10 border-green-500/20 dark:bg-green-500/5",
  orange: "text-orange-500 bg-orange-500/10 border-orange-500/20 dark:bg-orange-500/5",
  red: "text-red-500 bg-red-500/10 border-red-500/20 dark:bg-red-500/5",
  yellow: "text-yellow-600 bg-yellow-500/10 border-yellow-500/20 dark:bg-yellow-500/5",
};

export function SharedToolLayout({
  title,
  description,
  icon: Icon,
  iconColor = "blue",
  backHref = "/tools",
  maxWidth = "4xl",
  actions,
  children,
}: SharedToolLayoutProps) {
  const containerClass = maxWidth === "7xl" ? "max-w-7xl" : "max-w-4xl";

  return (
    <div className="w-full min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className={cn("mx-auto space-y-6 md:space-y-8", containerClass)}>
        {/* Navigation & Actions Row */}
        <div className="flex items-center justify-between animate-fade-in">
          <Link href={backHref}>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full hover:bg-muted/50 gap-2 text-muted-foreground hover:text-foreground transition-colors h-9 px-3"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-xs sm:text-sm font-medium">Back</span>
            </Button>
          </Link>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>

        {/* Title, Icon, and Description Row */}
        <div className="flex items-start gap-4 p-5 sm:p-6 glass-panel rounded-[24px] border border-border/80 bg-card/65 shadow-sm animate-fade-in">
          {/* Icon Badge */}
          <div className={cn(
            "h-12 w-12 sm:h-14 sm:w-14 rounded-2xl flex items-center justify-center border shrink-0 shadow-sm transition-transform hover:scale-105 duration-300",
            colorMap[iconColor]
          )}>
            <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>

          {/* Text Info */}
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground leading-none">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        {/* Tool Workspace Content */}
        <div className="w-full animate-fade-in">
          {children}
        </div>
      </div>
    </div>
  );
}
