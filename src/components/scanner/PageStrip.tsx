"use client";

import { useRef } from "react";
import { useScannerStore, ScannerPage } from "./store";
import { Trash2, Copy, Plus, GripVertical, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageStripProps {
  onCameraTrigger: () => void;
}

export function PageStrip({ onCameraTrigger }: PageStripProps) {
  const { pages, currentPageId } = useScannerStore();
  const removePage = useScannerStore((state) => state.removePage);
  const duplicatePage = useScannerStore((state) => state.duplicatePage);
  const setCurrentPage = useScannerStore((state) => state.setCurrentPage);
  const reorderPages = useScannerStore((state) => state.reorderPages);
  const addPages = useScannerStore((state) => state.addPages);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addPages(Array.from(e.target.files));
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // HTML5 Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, overId: string) => {
    e.preventDefault();
    const activeId = e.dataTransfer.getData("text/plain");
    if (activeId && activeId !== overId) {
      reorderPages(activeId, overId);
    }
  };

  return (
    <aside className="w-full lg:w-44 border-b lg:border-b-0 lg:border-r border-border bg-card flex flex-row lg:flex-col h-32 lg:h-full overflow-hidden select-none shrink-0">
      {/* Thumbnail Strip Scroll Container */}
      <div className="flex-1 overflow-x-auto lg:overflow-y-auto p-3 flex flex-row lg:flex-col gap-3 lg:space-y-4 custom-scrollbar">
        <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider px-1 hidden lg:block">
          Pages ({pages.length})
        </h3>
        
        <div className="flex flex-row lg:flex-col gap-3 space-y-0 lg:space-y-3">
          {pages.map((p, idx) => {
            const isSelected = p.id === currentPageId;
            return (
              <div
                key={p.id}
                draggable
                onDragStart={(e) => handleDragStart(e, p.id)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, p.id)}
                onClick={() => setCurrentPage(p.id)}
                className={cn(
                  "group relative bg-card rounded-xl p-1.5 border-2 cursor-pointer transition-all active:scale-98 flex flex-col gap-1.5 hover:shadow-md shrink-0 w-20 lg:w-full",
                  isSelected
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border hover:border-primary/45"
                )}
              >
                {/* Image Aspect ratio container */}
                <div className="aspect-[3/4] bg-muted dark:bg-zinc-800 rounded-lg overflow-hidden border border-border relative flex items-center justify-center">
                  {p.croppedUrl ? (
                    <img
                      src={p.croppedUrl}
                      alt={`Page ${idx + 1}`}
                      className="w-full h-full object-cover transition-opacity duration-200"
                    />
                  ) : (
                    <FileText className="w-8 h-8 text-muted-foreground" />
                  )}
                  
                  {/* Hover Quick Actions */}
                  <div className="absolute top-1 right-1 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicatePage(p.id);
                      }}
                      className="p-1 bg-background hover:bg-muted border border-border rounded shadow text-muted-foreground hover:text-foreground transition-colors"
                      title="Duplicate Page"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removePage(p.id);
                      }}
                      className="p-1 bg-destructive hover:bg-destructive-foreground border border-destructive rounded shadow text-destructive-foreground hover:text-white transition-colors"
                      title="Delete Page"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Page Label & Drag Handle */}
                <div className="flex items-center justify-between px-0.5">
                  <span
                    className={cn(
                      "text-[10px] lg:text-xs font-semibold truncate",
                      isSelected ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    Page {idx + 1}
                  </span>
                  <GripVertical className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-muted-foreground/60 cursor-grab active:cursor-grabbing group-hover:text-primary transition-colors hidden lg:block" />
                </div>
              </div>
            );
          })}

          {/* Add Page Actions */}
          <div className="flex flex-row lg:flex-col gap-2 pt-0 lg:pt-2">
            <button
              onClick={triggerFileInput}
              className="w-20 lg:w-full aspect-[3/4] border-2 border-dashed border-border hover:border-primary hover:bg-primary/5 rounded-xl flex flex-col items-center justify-center gap-1 lg:gap-2 text-muted-foreground hover:text-primary transition-all duration-200 shrink-0"
            >
              <Plus className="w-4 h-4 lg:w-5 lg:h-5" />
              <span className="text-[10px] lg:text-xs font-semibold">Add Page</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
        </div>
      </div>
    </aside>
  );
}
