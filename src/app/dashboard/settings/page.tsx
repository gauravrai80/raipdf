"use client";

import { useSession } from "next-auth/react";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppButton } from "@/components/ui/AppButton";
import { Settings, Shield, User } from "lucide-react";

export default function SettingsPage() {
  const { data: session } = useSession();

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <PageHeader 
        title="Settings" 
        description="Manage your account preferences and security credentials."
        icon={<Settings className="w-6 h-6 text-primary" />}
      />

      <div className="bg-card p-6 md:p-8 rounded-[20px] border border-border shadow-sm space-y-6">
        <div className="flex items-center gap-3 border-b border-border pb-4">
          <div className="p-2 bg-secondary rounded-lg text-muted-foreground border border-border">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">Profile Information</h3>
            <p className="text-sm text-muted-foreground mt-0.5">Your personal credentials linked to this account.</p>
          </div>
        </div>
        
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Full Name</label>
            <input 
              type="text" 
              className="flex h-11 w-full rounded-lg border border-input bg-secondary px-4 py-2 text-sm text-muted-foreground cursor-not-allowed outline-none select-none font-sans" 
              value={session?.user?.name || ""} 
              disabled 
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Email Address</label>
            <input 
              type="email" 
              className="flex h-11 w-full rounded-lg border border-input bg-secondary px-4 py-2 text-sm text-muted-foreground cursor-not-allowed outline-none select-none font-sans" 
              value={session?.user?.email || ""} 
              disabled 
            />
          </div>
        </div>
        
        <div className="pt-4 border-t border-border flex justify-end">
          <AppButton 
            variant="primary" 
            disabled 
            className="opacity-50 cursor-not-allowed"
          >
            Save Changes
          </AppButton>
        </div>
      </div>

      {/* Mock Security Panel */}
      <div className="bg-card p-6 md:p-8 rounded-[20px] border border-border shadow-sm space-y-6">
        <div className="flex items-center gap-3 border-b border-border pb-4">
          <div className="p-2 bg-secondary rounded-lg text-muted-foreground border border-border">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">Security Settings</h3>
            <p className="text-sm text-muted-foreground mt-0.5">Manage authentication protocols and two-factor configurations.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-secondary/50 border border-border rounded-xl">
            <div>
              <p className="text-sm font-semibold text-foreground">Two-Factor Authentication</p>
              <p className="text-xs text-muted-foreground mt-0.5">Add an extra layer of protection to your account.</p>
            </div>
            <AppButton variant="secondary" size="sm" disabled className="opacity-50 cursor-not-allowed">
              Configure
            </AppButton>
          </div>
        </div>
      </div>
    </div>
  );
}
