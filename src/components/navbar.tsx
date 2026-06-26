"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { AppButton } from "@/components/ui/AppButton";
import { Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "@/components/logo";

export function Navbar() {
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  return (
    <>
      <nav className="fixed top-0 z-50 w-full border-b border-white/10 bg-background/60 backdrop-blur-xl">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center group">
              <Logo variant="auto" size="md" />
            </Link>
          </div>

          {/* Desktop Navigation - Centered */}
          <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
            <Link 
              href="/tools" 
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors duration-200"
            >
              All Tools
            </Link>
            <Link 
              href="/pricing" 
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors duration-200"
            >
              Pricing
            </Link>
            <Link 
              href="/faq" 
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors duration-200"
            >
              FAQ
            </Link>
          </div>

          {/* Actions - Right */}
          <div className="hidden md:flex items-center gap-4">
            <ThemeToggle />

            {session ? (
              <div className="flex items-center gap-4">
                <Link href="/dashboard">
                  <AppButton variant="secondary" size="sm">Dashboard</AppButton>
                </Link>
                <AppButton 
                  onClick={() => signOut()} 
                  variant="ghost" 
                  size="sm" 
                  className="hover:text-destructive hover:bg-destructive/10"
                >
                  Sign Out
                </AppButton>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link href="/login">
                  <AppButton variant="ghost" size="sm">Log in</AppButton>
                </Link>
                <Link href="/login?tab=register">
                  <AppButton variant="primary" size="sm">
                    Sign up
                  </AppButton>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center gap-4">
            <ThemeToggle />
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-foreground p-2"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
        </div>
      </nav>

      {/* Mobile Navigation Sidebar */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Blurred Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden fixed inset-0 top-16 z-40 bg-black/40 backdrop-blur-md"
              onClick={() => setIsOpen(false)}
            />
            
            {/* Sliding Sidebar */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="md:hidden fixed top-16 right-0 bottom-0 w-[80%] max-w-sm bg-background border-l border-white/5 shadow-2xl z-50 overflow-y-auto p-6 flex flex-col gap-6"
            >
              <Link href="/tools" className="p-3 text-lg font-medium hover:bg-muted rounded-md transition-colors" onClick={() => setIsOpen(false)}>
                All Tools
              </Link>
              <Link href="/pricing" className="p-3 text-lg font-medium hover:bg-muted rounded-md transition-colors" onClick={() => setIsOpen(false)}>
                Pricing
              </Link>
              <Link href="/faq" className="p-3 text-lg font-medium hover:bg-muted rounded-md transition-colors" onClick={() => setIsOpen(false)}>
                FAQ
              </Link>
              <div className="h-px w-full bg-border"></div>
              {session ? (
                <>
                  <Link href="/dashboard" className="p-3 text-lg font-medium hover:bg-muted rounded-md transition-colors" onClick={() => setIsOpen(false)}>
                    Dashboard
                  </Link>
                  <Link href="/dashboard/history" className="p-3 text-lg font-medium hover:bg-muted rounded-md transition-colors" onClick={() => setIsOpen(false)}>
                    History
                  </Link>
                  <Link href="/dashboard/billing" className="p-3 text-lg font-medium hover:bg-muted rounded-md transition-colors" onClick={() => setIsOpen(false)}>
                    Billing
                  </Link>
                  <Link href="/dashboard/settings" className="p-3 text-lg font-medium hover:bg-muted rounded-md transition-colors" onClick={() => setIsOpen(false)}>
                    Settings
                  </Link>
                  <AppButton onClick={() => { signOut(); setIsOpen(false); }} variant="secondary" className="w-full justify-start h-12 text-base mt-2">
                    Sign Out
                  </AppButton>
                </>
              ) : (
                <div className="flex flex-col gap-4 mt-2">
                  <Link href="/login" className="w-full" onClick={() => setIsOpen(false)}>
                    <AppButton variant="secondary" className="w-full h-12 text-base">
                      Log in
                    </AppButton>
                  </Link>
                  <Link href="/login?tab=register" className="w-full" onClick={() => setIsOpen(false)}>
                    <AppButton variant="primary" className="w-full h-12 text-base">
                      Sign up
                    </AppButton>
                  </Link>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
