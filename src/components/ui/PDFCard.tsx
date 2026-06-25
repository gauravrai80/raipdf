"use client";

import { motion } from "framer-motion";
import { FileText, Download, Trash2, Eye, Calendar, HardDrive } from "lucide-react";
import { cn } from "@/lib/utils";

interface PDFCardProps {
  name: string;
  size: string;
  date?: string;
  pages?: number;
  downloadUrl?: string;
  onPreview?: () => void;
  onDelete?: () => void;
  className?: string;
}

export function PDFCard({
  name,
  size,
  date,
  pages,
  downloadUrl,
  onPreview,
  onDelete,
  className,
}: PDFCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={cn(
        "bg-card hover:bg-secondary border border-border rounded-xl p-4 flex items-center justify-between group transition-all duration-200 shadow-sm hover:shadow",
        className
      )}
    >
      <div className="flex items-center gap-4 flex-grow min-w-0">
        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
          <FileText className="w-5 h-5" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-semibold text-foreground truncate max-w-sm" title={name}>
            {name}
          </span>
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1 font-mono">
            <span className="flex items-center gap-1">
              <HardDrive className="w-3.5 h-3.5" />
              {size}
            </span>
            {pages && (
              <span>• {pages} {pages === 1 ? "page" : "pages"}</span>
            )}
            {date && (
              <span className="hidden sm:flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {date}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1">
        {onPreview && (
          <button
            onClick={onPreview}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
            title="Preview"
          >
            <Eye className="w-4.5 h-4.5" />
          </button>
        )}
        {downloadUrl && (
          <a
            href={downloadUrl}
            download={name}
            className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors flex items-center justify-center"
            title="Download"
          >
            <Download className="w-4.5 h-4.5" />
          </a>
        )}
        {onDelete && (
          <button
            onClick={onDelete}
            className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4.5 h-4.5" />
          </button>
        )}
      </div>
    </motion.div>
  );
}
