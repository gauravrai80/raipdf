"use client";

import { useSession } from "next-auth/react";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { AppButton } from "@/components/ui/AppButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { 
  FileText, Sparkles, HardDrive, UploadCloud, ChevronRight,
  Minimize, Combine, Split, Edit, Image, Lock, Unlock, Trash2, Type, Scan, Wrench
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

const getOperationDetails = (op: string) => {
  switch (op) {
    case "Document Scanner":
      return { icon: Scan, color: "text-red-500 bg-red-500/10 border-red-500/20" };
    case "Merge PDF":
      return { icon: Combine, color: "text-blue-500 bg-blue-500/10 border-blue-500/20" };
    case "Compress PDF":
      return { icon: Minimize, color: "text-green-500 bg-green-500/10 border-green-500/20" };
    case "Split PDF":
      return { icon: Split, color: "text-amber-500 bg-amber-500/10 border-amber-500/20" };
    case "Edit PDF":
      return { icon: Edit, color: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20" };
    case "Add Images to PDF":
    case "Images to PDF":
    case "PDF to JPG":
      return { icon: Image, color: "text-rose-500 bg-rose-500/10 border-rose-500/20" };
    case "Add Watermark":
      return { icon: FileText, color: "text-teal-500 bg-teal-500/10 border-teal-500/20" };
    case "Extract PDF Pages":
      return { icon: Sparkles, color: "text-purple-500 bg-purple-500/10 border-purple-500/20" };
    case "Remove PDF Pages":
      return { icon: Trash2, color: "text-red-500 bg-red-500/10 border-red-500/20" };
    case "Protect PDF":
      return { icon: Lock, color: "text-cyan-500 bg-cyan-500/10 border-cyan-500/20" };
    case "Unlock PDF":
      return { icon: Unlock, color: "text-violet-500 bg-violet-500/10 border-violet-500/20" };
    case "Add Text to PDF":
      return { icon: Type, color: "text-sky-500 bg-sky-500/10 border-sky-500/20" };
    case "Repair PDF":
      return { icon: Wrench, color: "text-yellow-500 bg-yellow-500/10 border-yellow-500/20" };
    default:
      return { icon: FileText, color: "text-muted-foreground bg-secondary border-border" };
  }
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

interface HistoryEntry {
  id: string;
  userId: string;
  operation: string;
  date: string;
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHistory() {
      if (!session?.user?.id) return;
      try {
        const res = await fetch("/api/history");
        if (res.ok) {
          const data = await res.json();
          setHistory(data.history || []);
        }
      } catch (err) {
        console.error("Failed to fetch history:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchHistory();
  }, [session]);

  const favorites = [
    { title: "Document Scanner", desc: "Scan & enhance pages", href: "/tools/document-scanner", icon: <Scan className="w-5 h-5 text-red-500" /> },
    { title: "AI Summarize", desc: "Extract key points", href: "/tools", icon: <Sparkles className="w-5 h-5 text-purple-500" /> },
    { title: "Compress PDF", desc: "Reduce file size", href: "/tools/compress", icon: <Minimize className="w-5 h-5 text-green-500" /> },
    { title: "Merge PDFs", desc: "Combine documents", href: "/tools/merge", icon: <Combine className="w-5 h-5 text-blue-500" /> }
  ];

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8 animate-fade-in">
      <PageHeader 
        title={`Welcome back, ${session?.user?.name || "User"}`}
        description="Here is an overview of your document workspace today."
      />

      {/* Stats Cards Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <DashboardCard 
          title="Recent PDFs" 
          value={loading ? "..." : history.length.toString()} 
          description="Total operations completed"
          icon={<FileText className="w-5 h-5 text-primary" />}
        />
        
        <DashboardCard 
          title="AI Actions" 
          value="0" 
          description="Summaries & translation operations"
          icon={<Sparkles className="w-5 h-5 text-purple-500" />}
        />

        <div className="glass-panel rounded-[20px] p-6 bg-card border border-border shadow-[0_4px_24px_-4px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:shadow-[0_8px_32px_rgba(0,0,0,0.05)] hover:border-primary/10 transition-all duration-300 relative overflow-hidden">
          <div className="flex justify-between items-start mb-4">
            <span className="text-sm font-medium text-muted-foreground">Storage</span>
            <div className="p-2 rounded-xl bg-secondary text-muted-foreground border border-border">
              <HardDrive className="w-5 h-5" />
            </div>
          </div>
          <div className="space-y-1">
            <h3 className="text-3xl font-bold text-foreground tracking-tight">0.0 GB</h3>
            <p className="text-xs text-muted-foreground leading-normal">0% of 10 GB limit used</p>
            <div className="w-full bg-secondary h-2 rounded-full mt-3 overflow-hidden">
              <div className="bg-primary h-full rounded-full transition-all duration-500" style={{ width: "0%" }} />
            </div>
          </div>
        </div>

        <div 
          onClick={() => router.push("/tools/merge")}
          className="bg-primary/5 hover:bg-primary/10 rounded-[20px] p-6 border border-primary/20 shadow-[0_4px_24px_-4px_rgba(220,38,38,0.02)] flex flex-col justify-between items-start cursor-pointer transition-colors duration-250 group"
        >
          <div className="p-3 bg-primary text-primary-foreground rounded-2xl shadow-sm border border-primary/15">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div className="w-full flex items-center justify-between mt-6">
            <span className="text-sm font-semibold text-primary group-hover:translate-x-1 transition-transform duration-200">
              Upload New PDF
            </span>
            <ChevronRight className="w-5 h-5 text-primary group-hover:translate-x-1 transition-transform duration-200" />
          </div>
        </div>
      </div>

      {/* Main Layout Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        
        {/* Recent Files Panel */}
        <div className="lg:col-span-2 bg-card rounded-[20px] border border-border shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-secondary/30">
            <h3 className="text-sm font-semibold text-foreground">Recent Activity</h3>
            <Link href="/dashboard/history">
              <AppButton variant="ghost" size="sm" className="text-xs">View All</AppButton>
            </Link>
          </div>
          
          <div className="p-6 flex flex-col gap-3">
            {loading ? (
              <div className="py-8 text-center text-sm text-muted-foreground animate-pulse">
                Loading history...
              </div>
            ) : history.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No recent activity. Try using some tools!
              </div>
            ) : (
              history.slice(0, 5).map((item, idx) => {
                const details = getOperationDetails(item.operation);
                const Icon = details.icon;
                return (
                  <div 
                    key={item.id || idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-border rounded-xl bg-card hover:bg-secondary/40 transition-colors duration-150 gap-4 animate-fade-in"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${details.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate max-w-sm">{item.operation}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{formatDate(item.date)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 justify-between sm:justify-end">
                      <span className="text-xs text-muted-foreground font-mono">Completed</span>
                      <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Favorite Tools Widget */}
        <div className="bg-card rounded-[20px] border border-border shadow-sm flex flex-col">
          <div className="px-6 py-4 border-b border-border bg-secondary/30">
            <h3 className="text-sm font-semibold text-foreground">Favorite Tools</h3>
          </div>
          
          <div className="p-6 flex flex-col gap-1.5 flex-1">
            {favorites.map((tool, idx) => (
              <Link 
                key={idx} 
                href={tool.href}
                className="flex items-center justify-between p-3.5 rounded-xl border border-transparent hover:border-border hover:bg-secondary/30 transition-all duration-200 group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-secondary border border-border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200">
                    {tool.icon}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{tool.title}</p>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">{tool.desc}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-200" />
              </Link>
            ))}
          </div>

          <div className="p-4 border-t border-border mt-auto">
            <Link href="/tools" className="w-full">
              <AppButton variant="secondary" className="w-full justify-center">
                Explore All Tools
              </AppButton>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
