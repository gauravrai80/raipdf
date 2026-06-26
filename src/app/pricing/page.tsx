"use client";

import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Check, Construction } from "lucide-react";
import { AppButton } from "@/components/ui/AppButton";

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow w-full max-w-5xl mx-auto pt-32 pb-24 px-6 animate-fade-in text-center">
        
        {/* Work In Progress Banner */}
        <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-600 dark:text-yellow-400 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-3 mb-12 max-w-3xl mx-auto">
          <Construction className="w-5 h-5 shrink-0" />
          <span className="font-medium text-sm">
            Pricing and billing integration is currently a <strong>Work in Progress</strong>. All features are currently free to use!
          </span>
        </div>

        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-foreground mb-4">
          Simple, transparent pricing
        </h1>
        <p className="text-lg text-muted-foreground mb-16 max-w-2xl mx-auto">
          Choose the plan that&apos;s right for you. Start for free, upgrade when you need more power and advanced AI features.
        </p>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto text-left items-stretch">
          {/* Free Plan */}
          <div className="glass-panel p-8 rounded-[20px] border border-border shadow-sm flex flex-col bg-card">
            <h3 className="text-2xl font-bold mb-1 text-foreground">Basic</h3>
            <p className="text-muted-foreground text-sm mb-6">Perfect for occasional use and simple PDF tasks.</p>
            <div className="mb-6 flex items-baseline">
              <span className="text-5xl font-extrabold text-foreground">$0</span>
              <span className="text-muted-foreground text-sm font-medium ml-1"> / month</span>
            </div>
            <ul className="space-y-4 mb-8 flex-1 text-sm">
              <li className="flex items-center gap-3 text-muted-foreground">
                <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                <span>Up to 15 MB per file</span>
              </li>
              <li className="flex items-center gap-3 text-muted-foreground">
                <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                <span>3 Document conversions per day</span>
              </li>
              <li className="flex items-center gap-3 text-muted-foreground">
                <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                <span>Standard processing speed</span>
              </li>
            </ul>
            <AppButton className="w-full" size="lg" variant="secondary">
              Current Plan
            </AppButton>
          </div>

          {/* Pro Plan */}
          <div className="glass-panel p-8 rounded-[20px] border-2 border-primary shadow-md relative flex flex-col bg-card !overflow-visible">
            <div className="absolute top-0 right-6 -translate-y-1/2 bg-primary text-primary-foreground px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest shadow-sm font-mono">
              Most Popular
            </div>
            <h3 className="text-2xl font-bold mb-1 text-foreground">Pro</h3>
            <p className="text-muted-foreground text-sm mb-6">For professionals who need unlimited access and AI features.</p>
            <div className="mb-6 flex items-baseline">
              <span className="text-5xl font-extrabold text-foreground">$9</span>
              <span className="text-muted-foreground text-sm font-medium ml-1"> / month</span>
            </div>
            <ul className="space-y-4 mb-8 flex-1 text-sm">
              <li className="flex items-center gap-3 text-foreground font-medium">
                <Check className="w-5 h-5 text-primary flex-shrink-0" />
                <span>Unlimited file size</span>
              </li>
              <li className="flex items-center gap-3 text-foreground font-medium">
                <Check className="w-5 h-5 text-primary flex-shrink-0" />
                <span>Unlimited conversions</span>
              </li>
              <li className="flex items-center gap-3 text-foreground font-medium">
                <Check className="w-5 h-5 text-primary flex-shrink-0" />
                <span>Advanced AI Summarization & Chat</span>
              </li>
              <li className="flex items-center gap-3 text-foreground font-medium">
                <Check className="w-5 h-5 text-primary flex-shrink-0" />
                <span>Priority processing queue</span>
              </li>
            </ul>
            <AppButton className="w-full shadow-lg shadow-primary/10" size="lg" variant="primary" disabled>
              Coming Soon
            </AppButton>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
