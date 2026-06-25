"use client";

import { PageHeader } from "@/components/ui/PageHeader";
import { AppButton } from "@/components/ui/AppButton";
import { CreditCard, Check, ShieldCheck } from "lucide-react";

export default function BillingPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <PageHeader 
        title="Billing & Subscription" 
        description="Review invoices, update credit cards, or change subscription levels."
        icon={<CreditCard className="w-6 h-6 text-primary" />}
      />

      <div className="bg-card p-8 md:p-12 rounded-[20px] border border-border shadow-sm flex flex-col items-center text-center space-y-8">
        <div className="p-4 bg-primary/10 text-primary border border-primary/10 rounded-full">
          <CreditCard className="w-8 h-8" />
        </div>
        
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-foreground">Free Workspace Plan</h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            You are currently on the free workspace tier. Upgrade to Pro to unlock unlimited PDF compilation, priority queue access, and OCR scanners.
          </p>
        </div>
        
        <div className="w-full max-w-md text-left space-y-3 bg-secondary/50 p-6 rounded-2xl border border-border">
          <h4 className="font-semibold text-xs uppercase tracking-wider text-muted-foreground mb-4 font-mono">Current Tier Limits</h4>
          
          <div className="flex items-center gap-3 text-sm text-foreground">
            <Check className="w-4 h-4 text-green-500 shrink-0" />
            <span>Up to 15 MB per compiling batch</span>
          </div>
          
          <div className="flex items-center gap-3 text-sm text-foreground">
            <Check className="w-4 h-4 text-green-500 shrink-0" />
            <span>3 PDF actions per 24-hour cycle</span>
          </div>
          
          <div className="flex items-center gap-3 text-sm text-foreground">
            <Check className="w-4 h-4 text-green-500 shrink-0" />
            <span>Standard API processing speed</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-center pt-2 w-full justify-center">
          <AppButton 
            variant="primary" 
            disabled 
            className="w-full sm:w-auto min-w-[200px] opacity-50 cursor-not-allowed"
          >
            Upgrade to Pro
          </AppButton>
          <AppButton 
            variant="secondary" 
            disabled 
            className="w-full sm:w-auto min-w-[200px] opacity-50 cursor-not-allowed"
          >
            View Billing History
          </AppButton>
        </div>
      </div>
    </div>
  );
}
