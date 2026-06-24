"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface LogoLoaderProps {
  className?: string;
  size?: number;
}

export function LogoLoader({ className, size = 64 }: LogoLoaderProps) {
  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      {/* Glow Effect Background */}
      <motion.div
        className="absolute inset-0 bg-primary/20 rounded-full blur-xl"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.5, 0.8, 0.5],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      
      {/* Icon with Pulse & Scale */}
      <motion.div
        animate={{
          scale: [1, 1.05, 1],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="relative z-10"
      >
        <Image
          src="/brand/logo-icon.png"
          alt="Loading..."
          width={size}
          height={size}
          className="object-contain drop-shadow-md"
          priority
        />
      </motion.div>
    </div>
  );
}
