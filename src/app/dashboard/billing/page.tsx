import { CreditCard, Check } from "lucide-react";

export default function BillingPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Billing & Plan</h1>
        <p className="text-muted-foreground mt-2">Manage your subscription and billing details.</p>
      </div>

      <div className="bg-card p-8 rounded-2xl border shadow-sm flex flex-col items-center text-center space-y-6">
        <div className="p-4 bg-primary/10 text-primary rounded-full mb-2">
          <CreditCard className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold mb-2">Free Plan</h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            You are currently on the free plan. Upgrade to Pro to unlock unlimited PDF processing, larger file sizes, and priority support.
          </p>
        </div>
        
        <div className="w-full max-w-sm text-left space-y-3 bg-muted/30 p-6 rounded-xl border border-border/50">
           <h4 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-4">Current Limits</h4>
           <div className="flex items-center gap-3 text-sm">
             <Check className="w-4 h-4 text-green-500" />
             <span>Up to 5 MB per file</span>
           </div>
           <div className="flex items-center gap-3 text-sm">
             <Check className="w-4 h-4 text-green-500" />
             <span>3 Conversions per day</span>
           </div>
           <div className="flex items-center gap-3 text-sm">
             <Check className="w-4 h-4 text-green-500" />
             <span>Standard Processing Speed</span>
           </div>
        </div>

        <button className="bg-primary text-primary-foreground hover:bg-primary/90 h-11 px-8 py-2 rounded-md font-medium transition-colors mt-4 opacity-50 cursor-not-allowed" disabled>
          Upgrade to Pro
        </button>
      </div>
    </div>
  );
}
