import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Check, Construction } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-6xl mx-auto py-16 px-6 animate-fade-in text-center">
        
        {/* Work In Progress Banner */}
        <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-600 dark:text-yellow-400 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-3 mb-12 max-w-3xl mx-auto">
          <Construction className="w-6 h-6" />
          <span className="font-medium">
            Pricing and billing integration is currently a <strong>Work in Progress</strong>. All features are currently free to use!
          </span>
        </div>

        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">
          Simple, transparent pricing
        </h1>
        <p className="text-xl text-muted-foreground mb-16 max-w-2xl mx-auto">
          Choose the plan that&apos;s right for you. Start for free, upgrade when you need more power and advanced AI features.
        </p>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto text-left">
          {/* Free Plan */}
          <div className="glass-panel p-8 rounded-3xl border border-border shadow-sm flex flex-col">
            <h3 className="text-2xl font-bold mb-2">Basic</h3>
            <p className="text-muted-foreground mb-6">Perfect for occasional use and simple PDF tasks.</p>
            <div className="mb-6">
              <span className="text-5xl font-extrabold">$0</span>
              <span className="text-muted-foreground"> / month</span>
            </div>
            <ul className="space-y-4 mb-8 flex-1">
              <li className="flex items-center gap-3">
                <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                <span>Up to 5 MB per file</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                <span>3 Document conversions per day</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                <span>Standard processing speed</span>
              </li>
            </ul>
            <Button className="w-full" size="lg" variant="outline">
              Current Plan
            </Button>
          </div>

          {/* Pro Plan */}
          <div className="glass-panel p-8 rounded-3xl border-2 border-[var(--neon-blue)] shadow-[0_0_30px_rgba(14,165,233,0.15)] relative flex flex-col transform md:-translate-y-4">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[var(--neon-blue)] text-white px-4 py-1 rounded-full text-sm font-bold uppercase tracking-widest shadow-md">
              Most Popular
            </div>
            <h3 className="text-2xl font-bold mb-2">Pro</h3>
            <p className="text-muted-foreground mb-6">For professionals who need unlimited access and AI features.</p>
            <div className="mb-6">
              <span className="text-5xl font-extrabold">$9</span>
              <span className="text-muted-foreground"> / month</span>
            </div>
            <ul className="space-y-4 mb-8 flex-1">
              <li className="flex items-center gap-3">
                <Check className="w-5 h-5 text-[var(--neon-blue)] flex-shrink-0" />
                <span className="font-medium">Unlimited file size</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="w-5 h-5 text-[var(--neon-blue)] flex-shrink-0" />
                <span className="font-medium">Unlimited conversions</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="w-5 h-5 text-[var(--neon-blue)] flex-shrink-0" />
                <span className="font-medium">Advanced AI Summarization & Chat</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="w-5 h-5 text-[var(--neon-blue)] flex-shrink-0" />
                <span className="font-medium">Priority processing queue</span>
              </li>
            </ul>
            <Button className="w-full bg-[var(--neon-blue)] hover:bg-[var(--neon-blue)]/90 text-white" size="lg" disabled>
              Coming Soon
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
