import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default function FAQPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto py-16 px-6 w-full animate-fade-in">
        <h1 className="text-4xl font-bold tracking-tight mb-4">Frequently Asked Questions</h1>
        <p className="text-xl text-muted-foreground mb-12">
          Everything you need to know about our PDF tools, privacy, and billing.
        </p>

        <div className="space-y-8">
          <div className="bg-card p-6 rounded-2xl border shadow-sm">
            <h3 className="text-xl font-semibold mb-2">Are my documents safe?</h3>
            <p className="text-muted-foreground">Yes. We process files locally on your browser or in temporary secure server environments. Your files are automatically deleted after processing. We do not store or read your documents.</p>
          </div>
          <div className="bg-card p-6 rounded-2xl border shadow-sm">
            <h3 className="text-xl font-semibold mb-2">Is the Free plan actually free?</h3>
            <p className="text-muted-foreground">Yes, the free plan gives you access to basic tools with standard usage limits. You can upgrade to Pro for unlimited use and advanced AI tools once billing is fully integrated.</p>
          </div>
          <div className="bg-card p-6 rounded-2xl border shadow-sm">
            <h3 className="text-xl font-semibold mb-2">What file types are supported?</h3>
            <p className="text-muted-foreground">Currently we support PDFs, Word (DOCX), Excel (XLSX), PowerPoint (PPTX), and common image formats (JPG, PNG) depending on the specific tool you are using.</p>
          </div>
          <div className="bg-card p-6 rounded-2xl border shadow-sm">
            <h3 className="text-xl font-semibold mb-2">Do I need an account to use the tools?</h3>
            <p className="text-muted-foreground">Basic features are available without an account. However, creating a free account allows you to track your history and bypass certain guest limits.</p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
