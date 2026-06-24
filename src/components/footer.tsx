import Link from "next/link";
import { Layers, Globe, MessageSquare, Mail } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full border-t border-[var(--glass-border)] bg-background/50 backdrop-blur-sm mt-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="flex flex-col gap-4">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="bg-primary text-primary-foreground p-1.5 rounded-lg group-hover:shadow-[0_0_15px_var(--neon-blue)] transition-shadow">
                <Layers className="h-5 w-5" />
              </div>
              <span className="font-bold text-lg tracking-tight">
                RAI<span className="text-gradient">PDF</span>
              </span>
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
            <Link href="/tools/convert" className="text-sm text-muted-foreground hover:text-[var(--neon-blue)] transition-colors">Convert PDF</Link>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-semibold">Company</h3>
            <Link href="/about" className="text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">About</Link>
            <Link href="/pricing" className="text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">Pricing</Link>
            <Link href="/blog" className="text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">Blog</Link>
            <Link href="/contact" className="text-sm text-muted-foreground hover:text-[var(--neon-purple)] transition-colors">Contact</Link>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-semibold">Legal</h3>
            <Link href="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Terms of Service</Link>
            <Link href="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Privacy Policy</Link>
            <Link href="/cookies" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Cookie Policy</Link>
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
