import Link from "next/link";
import { Globe, MessageSquare, Mail } from "lucide-react";
import { Logo } from "@/components/logo";

export function Footer() {
  return (
    <footer className="w-full mt-6 sm:mt-12 p-1 sm:p-4 lg:p-6">
      <div className="bg-black/5 dark:bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 container mx-auto px-3 py-5 sm:px-6 sm:py-10">
        <div className="grid grid-cols-4 gap-1.5 sm:gap-8">
          <div className="flex flex-col gap-2 col-span-4 md:col-span-1">
            <Link href="/" className="inline-block group">
              <Logo variant="auto" size="md" />
            </Link>
            <p className="text-muted-foreground text-xs sm:text-sm hidden md:block">
              The ultimate futuristic workspace for all your PDF tools. Merge, split, compress, and more with unparalleled ease.
            </p>
            <div className="flex gap-3 mt-0.5">
              <Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                <Globe className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
              </Link>
              <Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                <MessageSquare className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
              </Link>
              <Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                <Mail className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
              </Link>
            </div>
          </div>
          
          <div className="flex flex-col gap-1 sm:gap-2 col-span-1">
            <h3 className="font-semibold text-[11px] sm:text-base text-foreground">Tools</h3>
            <Link href="/tools/merge" className="text-[9.5px] sm:text-sm text-muted-foreground hover:text-[var(--neon-blue)] transition-colors">Merge PDF</Link>
            <Link href="/tools/split" className="text-[9.5px] sm:text-sm text-muted-foreground hover:text-[var(--neon-blue)] transition-colors">Split PDF</Link>
            <Link href="/tools/compress" className="text-[9.5px] sm:text-sm text-muted-foreground hover:text-[var(--neon-blue)] transition-colors">Compress PDF</Link>
            <Link href="/tools/pdf-to-word" className="text-[9.5px] sm:text-sm text-muted-foreground hover:text-[var(--neon-blue)] transition-colors">Convert PDF</Link>
          </div>

          <div className="flex flex-col gap-1 sm:gap-2 col-span-1">
            <h3 className="font-semibold text-[11px] sm:text-base text-foreground">Company</h3>
            <Link href="/faq" className="text-[9.5px] sm:text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">FAQ</Link>
            <Link href="/pricing" className="text-[9.5px] sm:text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">Pricing</Link>
            <Link href="/tools" className="text-[9.5px] sm:text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">All Tools</Link>
            <a href="mailto:gauravrai241005@gmail.com" className="text-[9.5px] sm:text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">Contact</a>
          </div>

          <div className="flex flex-col gap-1 sm:gap-2 col-span-1">
            <h3 className="font-semibold text-[11px] sm:text-base text-foreground">Legal</h3>
            <Link href="/faq" className="text-[9.5px] sm:text-sm text-muted-foreground hover:text-foreground transition-colors">Safety FAQ</Link>
            <Link href="/pricing" className="text-[9.5px] sm:text-sm text-muted-foreground hover:text-foreground transition-colors">Plan Details</Link>
            <Link href="/tools" className="text-[9.5px] sm:text-sm text-muted-foreground hover:text-foreground transition-colors">Tool Directory</Link>
          </div>
        </div>
        
        <div className="mt-5 pt-4 border-t border-[var(--glass-border)] flex flex-col md:flex-row justify-between items-center gap-2">
          <p className="text-[10px] sm:text-xs text-muted-foreground text-center md:text-left">
            &copy; {new Date().getFullYear()} Gaurav Rai. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-3 justify-center items-center">
            <a href="mailto:gauravrai241005@gmail.com" className="text-[10px] sm:text-xs text-muted-foreground hover:text-[var(--neon-blue)] transition-colors flex items-center gap-1">
              <Mail className="w-2.5 h-2.5" /> gauravrai241005@gmail.com
            </a>
            <div className="flex gap-1.5 items-center">
              <div className="h-1.5 w-1.5 rounded-full bg-green-500 shadow-[0_0_6px_#22c55e] animate-pulse" />
              <span className="text-[10px] sm:text-xs text-muted-foreground">All systems operational</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
