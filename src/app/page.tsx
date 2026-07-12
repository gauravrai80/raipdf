"use client";

import Link from "next/link";
import { AppButton } from "@/components/ui/AppButton";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ToolCard } from "@/components/ui/ToolCard";
import { motion } from "framer-motion";
import { 
  ArrowRight, 
  Combine, 
  Minimize, 
  FileText, 
  Type, 
  Sparkles,
  Shield, 
  Zap, 
  MessageSquare,
  HelpCircle,
  Scan,
  Fingerprint,
  Search
} from "lucide-react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  return (
    <>
      <Navbar />
      <main className="flex-1 flex flex-col items-center w-full">
        {/* Hero Section */}
        <section className="w-full max-w-7xl mx-auto px-6 lg:px-8 pt-32 pb-24 flex flex-col items-center text-center relative overflow-hidden">
          {/* Subtle Background Glows */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/5 dark:bg-primary/10 rounded-full blur-[120px] -z-10 pointer-events-none" />

          <Link href="/tools/enhance">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-8 cursor-pointer transition-all active:scale-95 duration-150 shadow-sm"
            >
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              <span>New: AI-powered scan & PDF enhancer is live</span>
              <ArrowRight className="h-3 w-3" />
            </motion.div>
          </Link>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-5xl md:text-7xl font-extrabold tracking-tight max-w-4xl mb-6 leading-[1.05] text-foreground"
          >
            Your intelligent workspace for <span className="text-primary">every PDF.</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-10 leading-relaxed"
          >
            Edit, convert, compress and understand documents faster with AI-powered PDF tools designed for professional workflows.
          </motion.p>
          
          {/* Homepage Search Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="w-full max-w-md mx-auto mb-10 px-4"
          >
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const q = formData.get("q") as string;
              if (q.trim()) {
                router.push(`/tools?search=${encodeURIComponent(q.trim())}`);
              } else {
                router.push("/tools");
              }
            }} className="relative flex items-center w-full">
              <Search className="absolute left-4 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                name="q"
                placeholder="Search 30+ tools (e.g. zip, merge, compress)..."
                className="w-full pl-12 pr-28 py-3.5 rounded-2xl border border-border bg-card/60 backdrop-blur-md text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm font-semibold shadow-md transition-all duration-200"
              />
              <button
                type="submit"
                className="absolute right-2 px-4 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-sm"
              >
                Search
              </button>
            </form>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto items-center justify-center"
          >
            <Link href="/login?tab=register" className="w-full sm:w-auto">
              <AppButton size="lg" className="w-full sm:w-auto min-w-[200px] shadow-lg shadow-primary/15 hover:shadow-primary/25 hover:-translate-y-0.5 duration-200">
                Start for Free
              </AppButton>
            </Link>
            <Link href="/tools" className="w-full sm:w-auto">
              <AppButton variant="secondary" size="lg" className="w-full sm:w-auto min-w-[200px]">
                Explore Tools
              </AppButton>
            </Link>
          </motion.div>

          {/* Hero Upload/Workspace Visual Area Mock */}
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-20 w-full max-w-4xl"
          >
            <div 
              onClick={() => router.push("/tools/document-scanner")}
              className="bg-card border border-border rounded-3xl p-16 flex flex-col items-center justify-center transition-all duration-500 hover:border-primary/40 hover:shadow-[0_0_50px_rgba(183,0,17,0.08)] group cursor-pointer shadow-sm relative overflow-hidden w-full"
            >
              {/* Hover Scanline Laser Animation */}
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-0 group-hover:opacity-100 group-hover:animate-scanline pointer-events-none" />
              
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-secondary/20 pointer-events-none" />
              <div className="h-20 w-20 bg-secondary dark:bg-zinc-900 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-primary/10 group-hover:text-primary transition-all duration-500 border border-border group-hover:border-primary/20 shadow-sm">
                <Scan className="h-10 w-10 text-muted-foreground group-hover:text-primary transition-colors duration-500" />
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-foreground mb-3 tracking-tight group-hover:text-primary transition-colors duration-500">
                Scan & Enhance Documents
              </h3>
              <p className="text-muted-foreground text-sm max-w-lg mb-8 leading-relaxed">
                Scan invoices, receipts, or paper documents with your camera, auto-detect edges, and instantly clean them up using our new AI-powered document enhancer.
              </p>
              <AppButton variant="secondary" className="group-hover:border-primary group-hover:text-primary group-hover:bg-primary/5 transition-all duration-300 px-8 py-5 rounded-xl font-semibold">
                Start Scanning
              </AppButton>
            </div>
          </motion.div>
        </section>

        {/* Popular Tools Bento-Grid Section */}
        <section className="w-full bg-secondary/50 dark:bg-zinc-900/30 py-24 border-t border-border">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="text-center md:text-left mb-16">
              <h2 className="text-3xl font-bold text-foreground mb-2">Powerful tools, simple workflow.</h2>
              <p className="text-muted-foreground">Everything you need to manage your documents in one place.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <ToolCard 
                title="Edit PDF" 
                description="Add text, images, shapes or freehand annotations to a PDF document."
                icon={<Type className="h-6 w-6" />}
                href="/tools/edit"
                color="yellow"
              />
              <ToolCard 
                title="Merge PDF" 
                description="Combine multiple PDFs and images into a single document."
                icon={<Combine className="h-6 w-6" />}
                href="/tools/merge"
                color="blue"
              />
              <ToolCard 
                title="AI PDF Enhancer" 
                description="Instantly clean up scanned pages, remove shadows, and sharpen blurred text."
                icon={<Sparkles className="h-6 w-6" />}
                href="/tools/enhance"
                color="red"
                isAi
              />
              <ToolCard 
                title="Compress PDF" 
                description="Reduce file size while optimizing for maximal PDF quality."
                icon={<Minimize className="h-6 w-6" />}
                href="/tools/compress"
                color="green"
              />
            </div>

            <div className="mt-12 text-center">
              <Link href="/tools">
                <AppButton variant="ghost" className="text-primary hover:text-primary hover:bg-primary/5 font-semibold gap-1">
                  View all 20+ tools <ArrowRight className="h-4 w-4" />
                </AppButton>
              </Link>
            </div>
          </div>
        </section>

        {/* Features / Security Section */}
        <section className="w-full py-24 max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-6">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight">
                Designed for speed, built for security.
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                We process files on secure servers using end-to-end encryption. All documents are automatically deleted within 1 hour of processing to guarantee your absolute privacy.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
                <div className="flex gap-3">
                  <div className="p-2 h-10 w-10 bg-primary/10 text-primary border border-primary/10 rounded-xl flex items-center justify-center shrink-0">
                    <Zap className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">Lightning Speed</h4>
                    <p className="text-sm text-muted-foreground mt-1">Processed in seconds using optimized engines.</p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <div className="p-2 h-10 w-10 bg-primary/10 text-primary border border-primary/10 rounded-xl flex items-center justify-center shrink-0">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">Bank-Grade Protection</h4>
                    <p className="text-sm text-muted-foreground mt-1">Secure 256-bit SSL encryption on all actions.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="p-2 h-10 w-10 bg-primary/10 text-primary border border-primary/10 rounded-xl flex items-center justify-center shrink-0">
                    <Fingerprint className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">Strict Privacy</h4>
                    <p className="text-sm text-muted-foreground mt-1">No file indexing. Complete removal after 60 mins.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="p-2 h-10 w-10 bg-primary/10 text-primary border border-primary/10 rounded-xl flex items-center justify-center shrink-0">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">Premium Quality</h4>
                    <p className="text-sm text-muted-foreground mt-1">No watermarks or compression artifacts.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 to-transparent rounded-3xl blur-[85px] opacity-30 -z-10" />
              <div className="glass-panel rounded-3xl p-10 border border-border bg-card flex flex-col justify-center items-center text-center aspect-[4/3] shadow-md">
                <div className="h-20 w-20 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-6 shadow-sm border border-primary/10">
                  <Combine className="h-10 w-10" />
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-2">Workspace Preview</h3>
                <p className="text-muted-foreground max-w-sm mb-6 text-sm">
                  Drag and drop files to rearrange sheets, merge instantly, and edit text on-the-fly.
                </p>
                <Link href="/tools/merge">
                  <AppButton variant="secondary" className="shadow-sm">Try Workspace</AppButton>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Quick Preview */}
        <section className="w-full bg-secondary/50 dark:bg-zinc-900/30 py-24 border-t border-border">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-foreground mb-2">Simple, transparent pricing</h2>
              <p className="text-muted-foreground">Start for free, upgrade when you need more power.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* Free Plan */}
              <div className="glass-panel rounded-[20px] p-8 flex flex-col bg-card border border-border shadow-sm">
                <h3 className="text-xl font-bold mb-1 text-foreground">Free</h3>
                <div className="text-4xl font-extrabold text-foreground mb-6">$0<span className="text-lg font-normal text-muted-foreground">/month</span></div>
                <p className="text-muted-foreground text-sm mb-6">Perfect for occasional use.</p>
                
                <ul className="space-y-4 mb-8 flex-1 text-sm">
                  <li className="flex items-center gap-3 text-muted-foreground">
                    <span className="text-green-500 font-bold">✓</span>
                    <span>Access to basic PDF tools</span>
                  </li>
                  <li className="flex items-center gap-3 text-muted-foreground">
                    <span className="text-green-500 font-bold">✓</span>
                    <span>Process up to 3 files per day</span>
                  </li>
                  <li className="flex items-center gap-3 text-muted-foreground">
                    <span className="text-green-500 font-bold">✓</span>
                    <span>Max file size 15MB</span>
                  </li>
                </ul>
                
                <Link href="/login?tab=register" className="w-full">
                  <AppButton variant="secondary" className="w-full h-11">
                    Get Started
                  </AppButton>
                </Link>
              </div>

              {/* Pro Plan */}
              <div className="glass-panel rounded-[20px] p-8 flex flex-col bg-card border border-primary/30 shadow-md relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-1.5 bg-primary" />
                <div className="flex justify-between items-start">
                  <h3 className="text-xl font-bold text-foreground">Pro</h3>
                  <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                    Popular
                  </span>
                </div>
                <div className="text-4xl font-extrabold text-foreground mb-6 mt-1">$9<span className="text-lg font-normal text-muted-foreground">/month</span></div>
                <p className="text-muted-foreground text-sm mb-6">For professionals and teams.</p>
                
                <ul className="space-y-4 mb-8 flex-1 text-sm">
                  <li className="flex items-center gap-3 text-foreground font-medium">
                    <span className="text-primary font-bold">✓</span>
                    <span>Unlimited file processing</span>
                  </li>
                  <li className="flex items-center gap-3 text-foreground font-medium">
                    <span className="text-primary font-bold">✓</span>
                    <span>Max file size 2GB</span>
                  </li>
                  <li className="flex items-center gap-3 text-foreground font-medium">
                    <span className="text-primary font-bold">✓</span>
                    <span>Batch processing</span>
                  </li>
                  <li className="flex items-center gap-3 text-foreground font-medium">
                    <span className="text-primary font-bold">✓</span>
                    <span>Advanced AI OCR & Translation</span>
                  </li>
                </ul>
                
                <Link href="/pricing" className="w-full">
                  <AppButton variant="primary" className="w-full h-11 shadow-sm">
                    Upgrade to Pro
                  </AppButton>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="w-full py-24 max-w-4xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-2 flex items-center justify-center gap-2">
              <HelpCircle className="h-7 w-7 text-primary" /> FAQ
            </h2>
            <p className="text-muted-foreground">Common questions about the RaiPDF Premium Document Workspace.</p>
          </div>

          <div className="space-y-6">
            <div className="glass-panel rounded-[20px] p-6 bg-card border border-border">
              <h4 className="font-semibold text-foreground text-base">Is my data secure on RaiPDF?</h4>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                Yes, absolutely. We use bank-grade 256-bit SSL encryption to secure your files. All documents are automatically and permanently deleted from our servers within 1 hour after processing.
              </p>
            </div>

            <div className="glass-panel rounded-[20px] p-6 bg-card border border-border">
              <h4 className="font-semibold text-foreground text-base">Are there any file size limits?</h4>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                Free users can upload files up to 15MB in size. Pro subscribers enjoy a generous file size limit of up to 2GB per document, enabling seamless processing of large books and legal drafts.
              </p>
            </div>

            <div className="glass-panel rounded-[20px] p-6 bg-card border border-border">
              <h4 className="font-semibold text-foreground text-base">Can I cancel my subscription?</h4>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                Yes, you can cancel your subscription at any time directly from your billing settings panel. You will retain access to Pro features until the end of your billing cycle.
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
