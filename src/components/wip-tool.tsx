import { Construction, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export function WipTool({ title }: { title: string }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto space-y-8 animate-fade-in text-center py-20 px-4">
        <div className="flex justify-center mb-6">
          <div className="w-24 h-24 bg-primary/10 flex items-center justify-center rounded-full">
            <Construction className="w-12 h-12 text-primary" />
          </div>
        </div>
        <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
        <p className="text-xl text-muted-foreground max-w-lg mx-auto">
          This tool is currently a <strong>Work in Progress</strong>. Our engineers are actively building this feature, and it will be available soon!
        </p>
        <div className="pt-8">
          <Link href="/tools">
            <Button size="lg" className="gap-2">
              <ArrowLeft className="w-5 h-5" />
              Back to All Tools
            </Button>
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
