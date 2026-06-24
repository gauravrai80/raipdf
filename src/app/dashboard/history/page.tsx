import { History } from "lucide-react";

export default function HistoryPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Processing History</h1>
        <p className="text-muted-foreground">You haven&apos;t converted any files yet.</p>
      </div>

      <div className="bg-card rounded-2xl border shadow-sm">
        <div className="p-16 text-center text-muted-foreground flex flex-col items-center space-y-4">
          <div className="p-4 bg-muted/50 rounded-full">
             <History className="w-10 h-10 opacity-50" />
          </div>
          <h3 className="text-lg font-medium text-foreground">No recent activity</h3>
          <p>You haven&apos;t used any tools recently. Try exploring our dashboard!</p>
        </div>
      </div>
    </div>
  );
}
