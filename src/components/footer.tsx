import Link from "next/link";
import { Globe, MessageSquare, Mail } from "lucide-react";
import { Logo } from "@/components/logo";

export function Footer() {
  return (
    <footer className="w-full mt-20 p-4 sm:p-6 lg:p-8">
      <div className="bg-black/5 dark:bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 container mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="flex flex-col gap-4">
            <Link href="/" className="inline-block group">
              <Logo variant="auto" size="lg" />
            </Link>
            <p className="text-muted-foreground text-sm">
              The ultimate futuristic workspace for all your PDF tools. Merge, split, compress, and more with unparalleled ease.
            </p>
            <div className="flex gap-4 mt-2">
              <Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                <Globe className="h-5 w-5" />
              </Link>
              <Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                <MessageSquare className="h-5 w-5" />
              </Link>
              <Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                <Mail className="h-5 w-5" />
              </Link>
            </div>
          </div>
          
          <div className="flex flex-col gap-3">
            <h3 className="font-semibold">Tools</h3>
            <Link href="/tools/merge" className="text-sm text-muted-foreground hover:text-[var(--neon-blue)] transition-colors">Merge PDF</Link>
            <Link href="/tools/split" className="text-sm text-muted-foreground hover:text-[var(--neon-blue)] transition-colors">Split PDF</Link>
            <Link href="/tools/compress" className="text-sm text-muted-foreground hover:text-[var(--neon-blue)] transition-colors">Compress PDF</Link>
            <Link href="/tools/pdf-to-word" className="text-sm text-muted-foreground hover:text-[var(--neon-blue)] transition-colors">Convert PDF</Link>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-semibold">Company</h3>
            <Link href="/faq" className="text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">FAQ</Link>
            <Link href="/pricing" className="text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">Pricing</Link>
            <Link href="/tools" className="text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">All Tools</Link>
            <a href="mailto:gauravrai241005@gmail.com" className="text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">Contact</a>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-semibold">Legal</h3>
            <Link href="/faq" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Safety FAQ</Link>
            <Link href="/pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Plan Details</Link>
            <Link href="/tools" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Tool Directory</Link>
          </div>
        </div>
        
        <div className="mt-12 pt-8 border-t border-[var(--glass-border)] flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Gaurav Rai. All rights reserved.
          </p>
          <div className="flex gap-4 items-center">
            <a href="mailto:gauravrai241005@gmail.com" className="text-xs text-muted-foreground hover:text-[var(--neon-blue)] transition-colors flex items-center gap-1">
              <Mail className="w-3 h-3" /> gauravrai241005@gmail.com
            </a>
            <div className="flex gap-2 items-center">
              <div className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e] animate-pulse" />
              <span className="text-xs text-muted-foreground">All systems operational</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
