import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ToolCard } from "@/components/tool-card";
import Link from "next/link";
import { 
  ArrowRight, 
  CheckCircle2, 
  Combine, 
  FileImage, 
  FileLock2, 
  FileText, 
  FileUp, 
  LockOpen, 
  Minimize, 
  Scissors, 
  Sparkles, 
  Type
} from "lucide-react";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="flex-1 flex flex-col items-center">
        {/* Hero Section */}
        <section className="w-full pt-24 pb-32 px-4 sm:px-6 lg:px-8 flex flex-col items-center text-center relative overflow-hidden">
          {/* Background Glows */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[var(--neon-blue)]/20 rounded-full blur-[120px] -z-10 mix-blend-screen pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/4 -translate-y-1/4 w-[500px] h-[500px] bg-[var(--neon-purple)]/20 rounded-full blur-[100px] -z-10 mix-blend-screen pointer-events-none" />
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass border-[var(--glass-border)] mb-8 animate-fade-in">
            <Sparkles className="h-4 w-4 text-[var(--neon-purple)]" />
            <span className="text-sm font-medium">Meet the future of PDF editing</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight max-w-4xl mb-6 leading-tight">
            All your PDF tools in one <span className="text-gradient">beautiful</span> workspace
          </h1>
          
          <p className="text-xl text-muted-foreground max-w-2xl mb-10 leading-relaxed">
            Merge, convert, compress, edit and secure PDFs with powerful tools built for modern workflows. Experience unparalleled speed and security.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <Link href="/tools" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto text-base h-12 px-8 bg-foreground text-background hover:bg-foreground/90 shadow-[0_0_20px_rgba(255,255,255,0.1)] dark:shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-all group">
                Explore Tools <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link href="/pricing" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full sm:w-auto text-base h-12 px-8 glass border-[var(--glass-border)] hover:bg-muted/50 transition-all">
                View Pricing
              </Button>
            </Link>
          </div>
        </section>

        {/* Popular Tools Section */}
        <section className="w-full py-24 px-4 sm:px-6 lg:px-8 bg-muted/30 border-y border-[var(--glass-border)] relative">
          <div className="container mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold mb-4">Most Popular Tools</h2>
              <p className="text-muted-foreground">Everything you need to manage your PDF documents efficiently.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 max-w-7xl mx-auto">
              <ToolCard 
                title="Merge PDF" 
                description="Combine multiple PDF files or pages into one seamless document."
                icon={<Combine className="h-7 w-7" />}
                href="/tools/merge"
                color="blue"
                isPopular
              />
              <ToolCard 
                title="Split PDF" 
                description="Separate one page or a whole set for easy conversion into independent PDF files."
                icon={<Scissors className="h-7 w-7" />}
                href="/tools/split"
                color="purple"
              />
              <ToolCard 
                title="Compress PDF" 
                description="Reduce file size while optimizing for maximal PDF quality."
                icon={<Minimize className="h-7 w-7" />}
                href="/tools/compress"
                color="green"
                isPopular
              />
              <ToolCard 
                title="PDF to Word" 
                description="Convert your PDFs to editable DOCX documents with incredible accuracy."
                icon={<FileText className="h-7 w-7" />}
                href="/tools/pdf-to-word"
                color="orange"
                isPopular
              />
              <ToolCard 
                title="Edit PDF" 
                description="Add text, images, shapes or freehand annotations to a PDF document."
                icon={<Type className="h-7 w-7" />}
                href="/tools/edit"
                color="yellow"
              />
              <ToolCard 
                title="PDF to JPG" 
                description="Convert each PDF page into a JPG or extract all images contained in a PDF."
                icon={<FileImage className="h-7 w-7" />}
                href="/tools/pdf-to-jpg"
                color="red"
              />
              <ToolCard 
                title="Protect PDF" 
                description="Encrypt your PDF with a password to prevent unauthorized access."
                icon={<FileLock2 className="h-7 w-7" />}
                href="/tools/protect"
                color="blue"
              />
              <ToolCard 
                title="Unlock PDF" 
                description="Remove PDF password security, giving you the freedom to use your PDFs."
                icon={<LockOpen className="h-7 w-7" />}
                href="/tools/unlock"
                color="purple"
              />
            </div>

            <div className="mt-16 text-center">
              <Link href="/tools">
                <Button variant="ghost" className="text-[var(--neon-blue)] hover:text-[var(--neon-blue)] hover:bg-[var(--neon-blue)]/10">
                  View all 20+ tools <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="w-full py-24 px-4 sm:px-6 lg:px-8">
          <div className="container mx-auto max-w-5xl">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold mb-6">Designed for speed, built for security.</h2>
                <p className="text-lg text-muted-foreground mb-8">
                  We process files on our secure servers using end-to-end encryption. All documents are automatically deleted within 2 hours of processing.
                </p>
                <ul className="space-y-4">
                  {[
                    "Lightning fast processing",
                    "Bank-grade 256-bit SSL Encryption",
                    "Works on any device or OS",
                    "No watermarks on your files",
                    "Batch processing for Pro users"
                  ].map((feature, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                      <span className="font-medium">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-tr from-[var(--neon-blue)] to-[var(--neon-purple)] rounded-3xl blur-[80px] opacity-20 -z-10" />
                <div className="glass-panel rounded-3xl p-8 aspect-square flex flex-col justify-center items-center text-center">
                  <div className="h-24 w-24 bg-gradient-to-br from-[var(--neon-blue)] to-[var(--neon-purple)] rounded-2xl flex items-center justify-center mb-6 shadow-2xl">
                    <FileUp className="h-12 w-12 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2">Drop your files here</h3>
                  <p className="text-muted-foreground">Upload from your computer, Google Drive, or Dropbox.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="w-full py-24 px-4 sm:px-6 lg:px-8 bg-muted/30 border-t border-[var(--glass-border)]">
          <div className="container mx-auto max-w-5xl">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold mb-4">Simple, transparent pricing</h2>
              <p className="text-muted-foreground">Start for free, upgrade when you need more power.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* Free Plan */}
              <div className="glass-panel rounded-3xl p-8 flex flex-col">
                <h3 className="text-2xl font-semibold mb-2">Free</h3>
                <div className="text-4xl font-bold mb-6">$0<span className="text-lg font-normal text-muted-foreground">/month</span></div>
                <p className="text-muted-foreground mb-6">Perfect for occasional use.</p>
                
                <ul className="space-y-4 mb-8 flex-1">
                  <li className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
                    <span>Access to all basic tools</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
                    <span>Process up to 2 files per day</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
                    <span>Max file size 15MB</span>
                  </li>
                </ul>
                
                <Button variant="outline" className="w-full h-12 glass border-[var(--glass-border)]">
                  Get Started
                </Button>
              </div>

              {/* Pro Plan */}
              <div className="glass-panel rounded-3xl p-8 flex flex-col relative overflow-hidden border-[var(--neon-blue)]/50 shadow-[0_0_30px_rgba(14,165,233,0.15)]">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[var(--neon-blue)] to-[var(--neon-purple)]" />
                <h3 className="text-2xl font-semibold mb-2 text-gradient">Pro</h3>
                <div className="text-4xl font-bold mb-6">$9<span className="text-lg font-normal text-muted-foreground">/month</span></div>
                <p className="text-muted-foreground mb-6">For professionals and teams.</p>
                
                <ul className="space-y-4 mb-8 flex-1">
                  <li className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-[var(--neon-blue)]" />
                    <span className="font-medium">Unlimited file processing</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-[var(--neon-blue)]" />
                    <span className="font-medium">Max file size 2GB</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-[var(--neon-blue)]" />
                    <span className="font-medium">Batch processing</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-[var(--neon-blue)]" />
                    <span className="font-medium">Advanced AI OCR & Translation</span>
                  </li>
                </ul>
                
                <Button className="w-full h-12 bg-primary text-primary-foreground shadow-[0_0_15px_rgba(14,165,233,0.3)] hover:shadow-[0_0_20px_rgba(14,165,233,0.5)] transition-all">
                  Upgrade to Pro
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
