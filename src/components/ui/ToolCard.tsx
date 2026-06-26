"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface ToolCardProps {
  title: string;
  description: string;
  icon: ReactNode;
  href: string;
  color?: "blue" | "purple" | "green" | "orange" | "red" | "yellow";
  isPopular?: boolean;
  isAi?: boolean;
  isComingSoon?: boolean;
  className?: string;
}

const colorMap = {
  blue: "text-blue-500 bg-blue-500/10 border-blue-500/20 dark:bg-blue-500/5",
  purple: "text-purple-500 bg-purple-500/10 border-purple-500/20 dark:bg-purple-500/5",
  green: "text-green-500 bg-green-500/10 border-green-500/20 dark:bg-green-500/5",
  orange: "text-orange-500 bg-orange-500/10 border-orange-500/20 dark:bg-orange-500/5",
  red: "text-red-500 bg-red-500/10 border-red-500/20 dark:bg-red-500/5",
  yellow: "text-yellow-600 bg-yellow-500/10 border-yellow-500/20 dark:bg-yellow-500/5",
};

export function ToolCard({
  title,
  description,
  icon,
  href,
  color = "blue",
  isPopular,
  isAi,
  isComingSoon = false,
  className,
}: ToolCardProps) {
  const innerContent = (
    <motion.div
      whileHover={isComingSoon ? {} : { y: -4 }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      className={cn(
        "glass-panel group rounded-[20px] p-6 h-full flex flex-col justify-between border border-border bg-card shadow-[0_4px_24px_-4px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_32px_-8px_rgba(183,0,17,0.08)] hover:border-primary/20 dark:hover:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.3)] transition-all duration-300 relative overflow-hidden",
        isComingSoon ? "opacity-60 cursor-not-allowed" : "cursor-pointer",
        className
      )}
    >
      {isPopular && !isComingSoon && !isAi && (
        <div className="absolute top-0 right-0 bg-blue-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider font-mono">
          Popular
        </div>
      )}

      {isAi && !isComingSoon && (
        <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider font-mono">
          AI Powered
        </div>
      )}

      {isComingSoon && (
        <div className="absolute top-4 right-4 bg-secondary text-muted-foreground text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider border border-border font-mono">
          Coming Soon
        </div>
      )}

      <div className="flex flex-col gap-4 h-full">
        <div className={cn(
          "h-12 w-12 rounded-xl flex items-center justify-center border font-sans",
          colorMap[color]
        )}>
          {icon}
        </div>
        
        <div className="flex-1 flex flex-col">
          <h3 className="text-lg font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">{title}</h3>
          <p className="text-muted-foreground text-sm line-clamp-2 leading-relaxed">
            {description}
          </p>
        </div>
      </div>
    </motion.div>
  );

  if (isComingSoon) {
    return <div className="h-full">{innerContent}</div>;
  }

  return (
    <Link href={href} className="block h-full">
      {innerContent}
    </Link>
  );
}
