"use client";

import Link from "next/link";
import { useSession, signIn, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Layers, Menu, X } from "lucide-react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "@/components/logo";

export function Navbar() {
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const isDashboard = pathname?.startsWith("/dashboard");

  return (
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

      {/* Mobile Navigation */}
      {isOpen && (
        <div className="md:hidden absolute top-full left-0 w-full h-[calc(100vh-64px)] bg-background overflow-y-auto border-t border-white/5 p-6 flex flex-col gap-6 z-50">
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
              <Link href="/dashboard" className="p-2 hover:bg-muted rounded-md" onClick={() => setIsOpen(false)}>
                Dashboard
              </Link>
              <Button onClick={() => { signOut(); setIsOpen(false); }} variant="outline" className="w-full justify-start">
                Sign Out
              </Button>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <Link href="/login" className="w-full mt-2" onClick={() => setIsOpen(false)}>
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
        </div>
      )}
    </nav>
  );
}
