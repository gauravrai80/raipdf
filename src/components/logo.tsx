"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface LogoProps {
  variant?: "primary" | "icon" | "light" | "dark" | "mono" | "auto";
  size?: "sm" | "md" | "lg";
  className?: string;
  priority?: boolean;
}

const sizeMap = {
  sm: { width: 120, height: 32, icon: 32 },
  md: { width: 135, height: 36, icon: 36 },
  lg: { width: 157, height: 42, icon: 42 },
};

export function Logo({ variant = "auto", size = "md", className, priority = false }: LogoProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch by waiting until mounted
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(t);
  }, []);

  // Determine the correct image source based on variant
  let src = "/brand/logo-primary.png";
  if (variant === "icon") src = "/brand/logo-icon.png";
  if (variant === "light") src = "/brand/logo-light.png";
  if (variant === "dark") src = "/brand/logo-dark.png";
  if (variant === "mono") src = "/brand/logo-monochrome.png";

  // Handle 'auto' variant (switch between light and dark)
  if (variant === "auto") {
    if (!mounted) {
      // Provide a transparent fallback or light logo during SSR to prevent layout shift
      src = "/brand/logo-light.png"; 
    } else {
      src = resolvedTheme === "dark" ? "/brand/logo-dark.png" : "/brand/logo-light.png";
    }
  }

  const dimensions = sizeMap[size];
  const isIcon = variant === "icon";

  return (
    <Image
      src={src}
      alt="RaiPDF Logo"
      width={isIcon ? dimensions.icon : dimensions.width}
      height={isIcon ? dimensions.icon : dimensions.height}
      priority={priority}
      className={cn(
        "object-contain transition-transform hover:scale-105 duration-300",
        variant === "auto" && !mounted ? "opacity-0" : "opacity-100",
        className
      )}
    />
  );
}
