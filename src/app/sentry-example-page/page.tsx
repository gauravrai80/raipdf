"use client";

import { Button } from "@/components/ui/button";

export default function SentryExamplePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen space-y-4">
      <h1 className="text-2xl font-bold">Sentry Setup Testing</h1>
      <p>Click the button below to throw a test error and complete your Sentry onboarding.</p>
      
      <Button 
        onClick={() => {
          throw new Error("Sentry Test Error from RaiPDF!");
        }}
        className="bg-red-600 hover:bg-red-700 text-white"
      >
        Throw Test Error
      </Button>
    </div>
  );
}
