"use client";

import Link from "next/link";
import { useSession, signIn, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Layers, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "@/components/logo";

export function Navbar() {
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const isDashboard = pathname?.startsWith("/dashboard");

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
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center group">
              <div className="hidden sm:block">
                <Logo variant="auto" size="md" />
              </div>
              <div className="block sm:hidden">
                <Logo variant="auto" size="sm" />
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            <Link href="/tools" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              All Tools
            </Link>
            <Link href="/pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Pricing
            </Link>
            <Link href="/faq" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              FAQ
            </Link>
            
            <div className="h-6 w-px bg-border"></div>

            <ThemeToggle />

            {session ? (
              <div className="flex items-center gap-4">
                <Link href="/dashboard">
                  <Button variant="ghost" className="text-sm font-medium">Dashboard</Button>
                </Link>
                <Button onClick={() => signOut()} variant="outline" className="border-[var(--glass-border)] hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50 transition-all">
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Link href="/login">
                  <Button variant="ghost">Log in</Button>
                </Link>
                <Link href="/login?tab=register">
                  <Button className="bg-primary text-primary-foreground shadow-[0_0_15px_rgba(14,165,233,0.3)] hover:shadow-[0_0_20px_rgba(14,165,233,0.5)] transition-all">
                    Sign up
                  </Button>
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
                  <Button onClick={() => { signOut(); setIsOpen(false); }} variant="outline" className="w-full justify-start h-12 text-base mt-2">
                    Sign Out
                  </Button>
                </>
              ) : (
                <div className="flex flex-col gap-4 mt-2">
                  <Link href="/login" className="w-full" onClick={() => setIsOpen(false)}>
                    <Button variant="outline" className="w-full h-12 text-base">
                      Log in
                    </Button>
                  </Link>
                  <Link href="/login?tab=register" className="w-full" onClick={() => setIsOpen(false)}>
                    <Button className="w-full h-12 text-base">
                      Sign up
                    </Button>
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
