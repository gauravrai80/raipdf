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
  Type,
  Sparkles,
  CheckCircle,
  FileCheck,
  LockKeyhole,
  ShieldCheck,
  Server,
  Zap,
  HelpCircle,
  Scan,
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
          <Link href="/tools/enhance">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-8 cursor-pointer transition-all active:scale-95 duration-150 shadow-sm"
            >
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              <span>New: Clean scans and manage PDFs faster with AI-powered tools</span>
              <ArrowRight className="h-3 w-3" />
            </motion.div>
          </Link>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-5xl md:text-7xl font-extrabold tracking-tight max-w-4xl mb-6 leading-[1.05] text-foreground"
          >
            Your easiest way to edit, convert, scan, and manage PDFs.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-10 leading-relaxed"
          >
            RaiPDF helps anyone work with documents in minutes. Merge files, compress large PDFs, convert formats, clean scanned pages, add text, protect files, and organize everything from one simple workspace.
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
                placeholder="Search tools like merge, compress, convert, scan..."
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
                Turn receipts, notes, forms, invoices, and paper documents into cleaner digital PDFs. Capture with your camera, fix edges, reduce shadows, and make text easier to read.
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
              <h2 className="text-3xl font-bold text-foreground mb-2">Popular tools for everyday PDF work.</h2>
              <p className="text-muted-foreground">Use the tools people need most, from quick edits to file conversion, without installing heavy desktop software.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <ToolCard
                title="Edit PDF"
                description="Add text, images, shapes, highlights, and notes to a PDF."
                icon={<Type className="h-6 w-6" />}
                href="/tools/edit"
                color="yellow"
              />
              <ToolCard
                title="Merge PDF"
                description="Combine multiple PDF files into one clean document."
                icon={<Combine className="h-6 w-6" />}
                href="/tools/merge"
                color="blue"
              />
              <ToolCard
                title="AI PDF Enhancer"
                description="Clean scanned pages, reduce shadows, and improve readability."
                icon={<Sparkles className="h-6 w-6" />}
                href="/tools/enhance"
                color="red"
                isAi
              />
              <ToolCard
                title="Compress PDF"
                description="Reduce file size while keeping your document easy to read."
                icon={<Minimize className="h-6 w-6" />}
                href="/tools/compress"
                color="green"
              />
            </div>

            <div className="mt-12 text-center">
              <Link href="/tools">
                <AppButton variant="ghost" className="text-primary hover:text-primary hover:bg-primary/5 font-semibold gap-1">
                  View all 30+ tools <ArrowRight className="h-4 w-4" />
                </AppButton>
              </Link>
            </div>
          </div>
        </section>

        {/* Features / Security Section */}
        <section className="w-full py-24 max-w-7xl mx-auto px-6 lg:px-8 text-center">
          <div className="space-y-6 max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight">
              Simple for anyone. Thoughtful behind the scenes.
            </h2>
            <p className="text-lg text-muted-foreground leading-relaxed">
              RaiPDF keeps the workflow easy for everyday users while using stricter validation, safer uploads, and clear error handling in the background.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12 max-w-6xl mx-auto text-left">
            
            {/* Card 1 */}
            <div className="glass-panel border border-border/60 bg-card rounded-[24px] p-8 shadow-sm flex flex-col gap-3 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary border border-primary/5 flex items-center justify-center shrink-0">
                  <CheckCircle className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Easy for Everyone</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                No technical setup. Pick a tool, upload your file, and download the result.
              </p>
            </div>

            {/* Card 2 */}
            <div className="glass-panel border border-border/60 bg-card rounded-[24px] p-8 shadow-sm flex flex-col gap-3 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary border border-primary/5 flex items-center justify-center shrink-0">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Smart Document Tools</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Handle everyday PDF tasks like editing, merging, converting, scanning, and compressing.
              </p>
            </div>

            {/* Card 3 */}
            <div className="glass-panel border border-border/60 bg-card rounded-[24px] p-8 shadow-sm flex flex-col gap-3 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary border border-primary/5 flex items-center justify-center shrink-0">
                  <FileCheck className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Safer File Handling</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Uploads are checked by type, size, format, and file content before processing.
              </p>
            </div>

            {/* Card 4 */}
            <div className="glass-panel border border-border/60 bg-card rounded-[24px] p-8 shadow-sm flex flex-col gap-3 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary border border-primary/5 flex items-center justify-center shrink-0">
                  <Zap className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Fast Results</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Finish common PDF tasks quickly in your browser.
              </p>
            </div>

            {/* Card 5 */}
            <div className="glass-panel border border-border/60 bg-card rounded-[24px] p-8 shadow-sm flex flex-col gap-3 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary border border-primary/5 flex items-center justify-center shrink-0">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">AI-Powered Insights</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Summarize, translate, and chat with your PDF documents instantly using advanced LLMs.
              </p>
            </div>

            {/* Card 6 */}
            <div className="glass-panel border border-border/60 bg-card rounded-[24px] p-8 shadow-sm flex flex-col gap-3 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary border border-primary/5 flex items-center justify-center shrink-0">
                  <Combine className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Batch Processing</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Merge, split, compress, or convert multiple files simultaneously with zero queue delay.
              </p>
            </div>

            {/* Card 7 */}
            <div className="glass-panel border border-border/60 bg-card rounded-[24px] p-8 shadow-sm flex flex-col gap-3 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary border border-primary/5 flex items-center justify-center shrink-0">
                  <LockKeyhole className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Private Temporary Processing</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Uploaded files are handled in temporary storage outside public folders.
              </p>
            </div>

            {/* Card 8 */}
            <div className="glass-panel border border-border/60 bg-card rounded-[24px] p-8 shadow-sm flex flex-col gap-3 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary border border-primary/5 flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Clear Messages</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Users see simple messages, while technical details stay in server logs.
              </p>
            </div>

            {/* Card 9 */}
            <div className="glass-panel border border-border/60 bg-card rounded-[24px] p-8 shadow-sm flex flex-col gap-3 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary border border-primary/5 flex items-center justify-center shrink-0">
                  <FileCheck className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Checked Uploads</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Files must match supported type, size, format, and real content.
              </p>
            </div>

          </div>
        </section>

        {/* Pricing Quick Preview */}
        <section className="w-full bg-secondary/50 dark:bg-zinc-900/30 py-24 border-t border-border">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-foreground mb-2">Simple plans for simple PDF work.</h2>
              <p className="text-muted-foreground">Start free for quick tasks. Upgrade when you need more power, larger files, and advanced tools.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* Free Plan */}
              <div className="glass-panel rounded-[20px] p-8 flex flex-col bg-card border border-border shadow-sm">
                <h3 className="text-xl font-bold mb-1 text-foreground">Free</h3>
                <div className="text-4xl font-extrabold text-foreground mb-6">$0<span className="text-lg font-normal text-muted-foreground">/month</span></div>
                <p className="text-muted-foreground text-sm mb-6">Great for quick PDF tasks.</p>

                <ul className="space-y-4 mb-8 flex-1 text-sm">
                  <li className="flex items-center gap-3 text-muted-foreground">
                    <CheckCircle className="h-4 w-4 shrink-0 text-green-500" />
                    <span>Access to essential PDF tools</span>
                  </li>
                  <li className="flex items-center gap-3 text-muted-foreground">
                    <CheckCircle className="h-4 w-4 shrink-0 text-green-500" />
                    <span>Limited daily processing</span>
                  </li>
                  <li className="flex items-center gap-3 text-muted-foreground">
                    <CheckCircle className="h-4 w-4 shrink-0 text-green-500" />
                    <span>Good for occasional use</span>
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
                <p className="text-muted-foreground text-sm mb-6">For frequent document work.</p>

                <ul className="space-y-4 mb-8 flex-1 text-sm">
                  <li className="flex items-center gap-3 text-foreground font-medium">
                    <CheckCircle className="h-4 w-4 shrink-0 text-primary" />
                    <span>More file processing</span>
                  </li>
                  <li className="flex items-center gap-3 text-foreground font-medium">
                    <CheckCircle className="h-4 w-4 shrink-0 text-primary" />
                    <span>Larger file support</span>
                  </li>
                  <li className="flex items-center gap-3 text-foreground font-medium">
                    <CheckCircle className="h-4 w-4 shrink-0 text-primary" />
                    <span>Batch tools</span>
                  </li>
                  <li className="flex items-center gap-3 text-foreground font-medium">
                    <CheckCircle className="h-4 w-4 shrink-0 text-primary" />
                    <span>Advanced AI, OCR, and translation tools</span>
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
            <p className="text-muted-foreground">Questions people ask before using RaiPDF.</p>
          </div>

          <div className="space-y-6">
            <div className="glass-panel rounded-[20px] p-6 bg-card border border-border">
              <h4 className="font-semibold text-foreground text-base">Is RaiPDF easy to use if I am not technical?</h4>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                Yes. Choose a tool, upload your file, and download the result. RaiPDF is designed for everyday users, not only technical teams.
              </p>
            </div>

            <div className="glass-panel rounded-[20px] p-6 bg-card border border-border">
              <h4 className="font-semibold text-foreground text-base">What can I do with RaiPDF?</h4>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                You can merge, compress, convert, edit, protect, unlock, organize, scan, enhance, OCR, translate, and manage PDFs from one workspace.
              </p>
            </div>

            <div className="glass-panel rounded-[20px] p-6 bg-card border border-border">
              <h4 className="font-semibold text-foreground text-base">Are uploaded files checked?</h4>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                Yes. RaiPDF checks file type, size, format, and content before processing supported uploads.
              </p>
            </div>

            <div className="glass-panel rounded-[20px] p-6 bg-card border border-border">
              <h4 className="font-semibold text-foreground text-base">Do I need to install software?</h4>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                No. RaiPDF runs in your browser, so you can use PDF tools without installing a desktop app.
              </p>
            </div>

            <div className="glass-panel rounded-[20px] p-6 bg-card border border-border">
              <h4 className="font-semibold text-foreground text-base">Can technical users trust the workflow?</h4>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                Yes. RaiPDF uses strict request validation, rate limiting, safer upload handling, controlled error responses, and server-side logging for debugging.
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
