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

export function FilterPanel() {
  const { currentPageId, pages, updatePageFilter } = useScannerStore();
  const page = pages.find((p) => p.id === currentPageId);

  const filters = [
    { id: "original", label: "Original", icon: <ImageIcon className="w-5 h-5" /> },
    { id: "auto", label: "Auto Enhance", icon: <Sparkles className="w-5 h-5" /> },
    { id: "document", label: "Document", icon: <FileText className="w-5 h-5" /> },
    { id: "bw", label: "Black & White", icon: <Contrast className="w-5 h-5" /> },
    { id: "grayscale", label: "Grayscale", icon: <SlidersHorizontal className="w-5 h-5" /> },
    { id: "receipt", label: "Receipt", icon: <Receipt className="w-5 h-5" /> },
    { id: "book", label: "Book", icon: <BookOpen className="w-5 h-5" /> },
    { id: "magazine", label: "Magazine", icon: <Book className="w-5 h-5" /> },
    { id: "colorboost", label: "Color Boost", icon: <Palette className="w-5 h-5" /> },
    { id: "cleanpaper", label: "Clean Paper", icon: <Eraser className="w-5 h-5" /> },
  ];

  if (!page) return null;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Enhancement Presets
        </h3>
        <span title="AI Assisted">
          <Wand2 className="w-4 h-4 text-primary animate-pulse" />
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-2">
        {filters.map((f) => (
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
    </section>
  );
}
