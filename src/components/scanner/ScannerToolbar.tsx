"use client";

import { useRef } from "react";
import { useScannerStore } from "./store";
import { RotateCcw, RotateCw, Trash2, RefreshCw, ZoomIn, ZoomOut, RotateCcw as ResetIcon, Crop, SlidersHorizontal } from "lucide-react";
import { AppButton } from "@/components/ui/AppButton";
import { cn } from "@/lib/utils";

interface ScannerToolbarProps {
  isEditingCrop: boolean;
  setIsEditingCrop: (editing: boolean) => void;
}

export function ScannerToolbar({ isEditingCrop, setIsEditingCrop }: ScannerToolbarProps) {
  const { currentPageId, pages, zoom, setZoom, toggleSettingsOpen, isSettingsOpen } = useScannerStore();
  const removePage = useScannerStore((state) => state.removePage);
  const updatePageRotation = useScannerStore((state) => state.updatePageRotation);
  const addPages = useScannerStore((state) => state.addPages);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const activePage = pages.find((p) => p.id === currentPageId);

  const handleReplace = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0 && currentPageId) {
      const file = e.target.files[0];
      // Replace the current page file and url
      const updatedUrl = URL.createObjectURL(file);
      useScannerStore.setState({
        pages: pages.map((p) =>
          p.id === currentPageId
            ? {
                ...p,
                file,
                originalUrl: updatedUrl,
                croppedUrl: updatedUrl,
                rotation: 0,
                filter: "original",
                ocrText: null,
                ocrProgress: 0,
                isOcrRunning: false,
                isOcrError: false,
              }
            : p
        ),
      });
    }
  };

  const handleZoomOut = () => {
    setZoom(Math.max(50, zoom - 10));
  };

  const handleZoomIn = () => {
    setZoom(Math.min(150, zoom + 10));
  };

  if (!activePage) return null;

  return (
    <div className="h-14 bg-card border-b border-border flex items-center justify-between px-3 sm:px-4 z-10 select-none">
      {/* Page Modifiers */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors font-medium text-xs sm:text-sm active:scale-95"
        >
          <RefreshCw className="w-4 h-4" />
          <span className="hidden sm:inline">Replace</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleReplace}
        />

        <div className="w-px h-4 bg-border mx-1" />

        <button
          onClick={() => updatePageRotation(activePage.id, "left")}
          className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors font-medium text-xs sm:text-sm active:scale-95"
          title="Rotate Left"
        >
          <RotateCcw className="w-4 h-4" />
          <span className="hidden sm:inline">Rotate L</span>
        </button>

        <button
          onClick={() => updatePageRotation(activePage.id, "right")}
          className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors font-medium text-xs sm:text-sm active:scale-95"
          title="Rotate Right"
        >
          <RotateCw className="w-4 h-4" />
          <span className="hidden sm:inline">Rotate R</span>
        </button>

        <div className="w-px h-4 bg-border mx-1" />

        <button
          onClick={() => setIsEditingCrop(!isEditingCrop)}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors font-medium text-xs sm:text-sm active:scale-95",
            isEditingCrop
              ? "bg-primary/10 text-primary hover:bg-primary/20"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary"
          )}
          title="Crop Boundaries"
        >
          <Crop className="w-4 h-4" />
          <span className="hidden sm:inline">{isEditingCrop ? "Exit Crop" : "Adjust Crop"}</span>
        </button>

        <div className="w-px h-4 bg-border mx-1" />

        <button
          onClick={() => removePage(activePage.id)}
          className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-lg transition-colors font-medium text-xs sm:text-sm active:scale-95"
          title="Delete Page"
        >
          <Trash2 className="w-4 h-4" />
          <span className="hidden sm:inline">Delete</span>
        </button>
      </div>

      <div className="flex items-center gap-2">
        {/* Canvas Zoom Tools */}
        <div className="hidden sm:flex items-center gap-2 bg-secondary/60 rounded-full px-3 py-1 border border-border">
          <button
            onClick={handleZoomOut}
            className="p-1 hover:bg-card rounded-full text-muted-foreground hover:text-foreground transition-all active:scale-90"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold font-mono w-10 text-center text-foreground">
            {zoom}%
          </span>
          <button
            onClick={handleZoomIn}
            className="p-1 hover:bg-card rounded-full text-muted-foreground hover:text-foreground transition-all active:scale-90"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          
          <div className="w-px h-3.5 bg-border mx-1" />
          
          <button
            onClick={() => setZoom(85)}
            className="p-1 hover:bg-card rounded-full text-muted-foreground hover:text-foreground transition-all active:scale-90"
            title="Reset Zoom"
          >
            <ResetIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Settings Toggle */}
        <button
          onClick={toggleSettingsOpen}
          className={cn(
            "lg:hidden flex items-center justify-center w-8 h-8 rounded-full border border-border transition-all active:scale-90",
            isSettingsOpen ? "bg-primary/10 border-primary text-primary" : "bg-secondary hover:bg-muted text-muted-foreground"
          )}
          title="Tuning & Filters"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
