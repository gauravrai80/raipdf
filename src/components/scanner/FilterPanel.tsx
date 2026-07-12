"use client";

import { useScannerStore } from "./store";
import { FilterCard } from "./FilterCard";
import {
  Image as ImageIcon,
  Sparkles,
  FileText,
  Contrast,
  SlidersHorizontal,
  Receipt,
  BookOpen,
  Book,
  Palette,
  Eraser,
  Wand2,
} from "lucide-react";

import { cn } from "@/lib/utils";

export function FilterPanel() {
  const { currentPageId, pages, updatePageFilter } = useScannerStore();
  const page = pages.find((p) => p.id === currentPageId);

  const mainFilters = [
    { id: "original", label: "Original", icon: <ImageIcon className="w-5 h-5" /> },
    { id: "auto", label: "Auto Enhance", icon: <Sparkles className="w-5 h-5" /> },
  ];

  const secondaryFilters = [
    { id: "document", label: "Document", icon: <FileText className="w-4 h-4" /> },
    { id: "bw", label: "Black & White", icon: <Contrast className="w-4 h-4" /> },
    { id: "grayscale", label: "Grayscale", icon: <SlidersHorizontal className="w-4 h-4" /> },
    { id: "receipt", label: "Receipt", icon: <Receipt className="w-4 h-4" /> },
    { id: "book", label: "Book", icon: <BookOpen className="w-4 h-4" /> },
    { id: "magazine", label: "Magazine", icon: <Book className="w-4 h-4" /> },
    { id: "colorboost", label: "Color Boost", icon: <Palette className="w-4 h-4" /> },
    { id: "cleanpaper", label: "Clean Paper", icon: <Eraser className="w-4 h-4" /> },
  ];

  if (!page) return null;

  return (
    <section className="flex flex-col gap-4">
      {/* Primary Enhancement Presets */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Enhancement Presets
          </h3>
          <span title="AI Assisted">
            <Wand2 className="w-4 h-4 text-primary animate-pulse" />
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {mainFilters.map((f) => (
            <FilterCard
              key={f.id}
              id={f.id}
              label={f.label}
              icon={f.icon}
              isActive={page.filter === f.id}
              onClick={() => updatePageFilter(page.id, f.id)}
            />
          ))}
        </div>
      </div>

      {/* Standard Filters Grid */}
      <div className="flex flex-col gap-2 pt-2 border-t border-border/50">
        <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80">
          Standard Filters
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          {secondaryFilters.map((f) => (
            <button
              key={f.id}
              onClick={() => updatePageFilter(page.id, f.id)}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold tracking-wide transition-all duration-150 cursor-pointer active:scale-95 text-left select-none",
                page.filter === f.id
                  ? "bg-primary/5 border-primary text-primary"
                  : "bg-card border-border hover:border-primary/30 text-muted-foreground hover:text-foreground"
              )}
            >
              <div className={page.filter === f.id ? "text-primary scale-105" : ""}>
                {f.icon}
              </div>
              <span className="truncate">{f.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
