import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { 
  History as HistoryIcon, Combine, Minimize, Split, Edit, Image, 
  FileText, Lock, Unlock, Trash2, Type, Sparkles, Calendar, Scan
} from "lucide-react";
import { AppButton } from "@/components/ui/AppButton";
import Link from "next/link";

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
    default:
      return { icon: FileText, color: "text-muted-foreground bg-secondary border-border" };
  }
};

const formatDate = (date: Date) => {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default async function HistoryPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Processing History</h1>
          <p className="text-muted-foreground">Please sign in to view your history.</p>
        </div>
      </div>
    );
  }

  const history = await prisma.history.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "desc" },
    take: 50,
  });

  if (history.length === 0) {
    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Processing History</h1>
          <p className="text-muted-foreground">View your PDF operations logs.</p>
        </div>

        <div className="bg-card rounded-[20px] border border-border shadow-sm">
          <div className="p-16 text-center text-muted-foreground flex flex-col items-center space-y-4">
            <div className="p-4 bg-secondary rounded-full border border-border">
               <HistoryIcon className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No recent activity</h3>
            <p>You haven&apos;t used any tools recently. Try exploring our dashboard!</p>
            <div className="pt-2">
              <Link href="/tools">
                <AppButton variant="primary">
                  Explore Tools
                </AppButton>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Processing History</h1>
        <p className="text-muted-foreground">Here is the log of all your completed PDF actions.</p>
      </div>

      <div className="bg-card rounded-[20px] border border-border shadow-sm overflow-hidden">
        <div className="divide-y divide-border">
          {history.map((item) => {
            const details = getOperationDetails(item.operation);
            const Icon = details.icon;
            return (
              <div 
                key={item.id}
                className="flex items-center justify-between p-6 hover:bg-secondary/20 transition-all duration-200"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${details.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{item.operation}</h3>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5 font-mono">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(item.date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold px-2.5 py-1 bg-green-500/10 border border-green-500/20 text-green-500 rounded-full font-mono">
                    Completed
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
