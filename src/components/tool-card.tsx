"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

import { ReactNode } from "react";

interface ToolCardProps {
  title: string;
  description: string;
  icon: ReactNode;
  href: string;
  color?: "blue" | "purple" | "green" | "orange" | "red" | "yellow";
  isPopular?: boolean;
  isComingSoon?: boolean;
}

const colorMap = {
  blue: "from-blue-500/20 to-cyan-500/20 border-blue-500/30 text-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.15)]",
  purple: "from-purple-500/20 to-fuchsia-500/20 border-purple-500/30 text-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.15)]",
  green: "from-emerald-500/20 to-teal-500/20 border-emerald-500/30 text-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.15)]",
  orange: "from-orange-500/20 to-amber-500/20 border-orange-500/30 text-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.15)]",
  red: "from-rose-500/20 to-red-500/20 border-rose-500/30 text-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.15)]",
  yellow: "from-yellow-500/20 to-amber-500/20 border-yellow-500/30 text-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.15)]",
};

export function ToolCard({
  title,
  description,
  icon,
  href,
  color = "blue",
  isPopular,
  isComingSoon = false,
}: ToolCardProps) {
  const CardContent = (
    <motion.div
      whileHover={isComingSoon ? {} : { scale: 1.03, translateY: -5 }}
      whileTap={isComingSoon ? {} : { scale: 0.98 }}
      className={cn(
        "glass-panel group rounded-2xl p-6 h-full transition-all duration-300 relative overflow-hidden",
        isComingSoon 
          ? "opacity-60 grayscale-[50%] cursor-not-allowed border-muted-foreground/20" 
          : "hover:border-white/20 hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:hover:shadow-[0_8px_30px_rgba(255,255,255,0.05)] cursor-pointer"
      )}
    >
      {!isComingSoon && <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent dark:from-white/5 dark:to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />}
      
      {isPopular && !isComingSoon && (
        <div className="absolute top-4 right-4 bg-gradient-to-r from-[var(--neon-blue)] to-[var(--neon-purple)] text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider">
          Popular
        </div>
      )}

      {isComingSoon && (
        <div className="absolute top-4 right-4 bg-muted text-muted-foreground text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider border border-border">
          Coming Soon
        </div>
      )}

      <div className={cn(
        "h-14 w-14 rounded-xl flex items-center justify-center bg-gradient-to-br border mb-4 relative z-10 transition-colors duration-300",
        colorMap[color]
      )}>
        {icon}
      </div>
      
      <h3 className="text-xl font-semibold mb-2 relative z-10">{title}</h3>
      <p className="text-muted-foreground text-sm relative z-10 line-clamp-2">
        {description}
      </p>
    </motion.div>
  );

  if (isComingSoon) {
    return <div className="block w-full h-full">{CardContent}</div>;
  }

  return (
    <Link href={href} className="block w-full h-full">
      {CardContent}
    </Link>
  );
}
