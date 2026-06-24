import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ArrowLeft, LucideIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface SharedToolLayoutProps {
  title: string;
  description: string;
  icon: LucideIcon;
  iconColorClass?: string;
  children: React.ReactNode;
}

export function SharedToolLayout({
  title,
  description,
  icon: Icon,
  iconColorClass = "text-primary",
  children,
}: SharedToolLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-4xl mb-8 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 animate-fade-in">
          <Link href="/dashboard" className="hidden sm:block">
            <Button variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          
          <div className="flex items-center gap-4">
            <div className={`inline-flex items-center justify-center h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-muted/50 ${iconColorClass} shadow-sm`}>
              <Icon className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-1">{title}</h1>
              <p className="text-muted-foreground">
                {description}
              </p>
            </div>
          </div>
        </div>

        <div className="w-full max-w-4xl">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
