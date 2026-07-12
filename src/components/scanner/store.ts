"use client";

import { create } from "zustand";

export interface Point {
  x: number; // 0 to 1
  y: number; // 0 to 1
}

export interface CropCorners {
  topLeft: Point;
  topRight: Point;
  bottomRight: Point;
  bottomLeft: Point;
}

export interface Adjustments {
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  sharpness: number; // -100 to 100
  exposure: number; // -100 to 100
  saturation: number; // -100 to 100
  whiteBalance: number; // -100 to 100 (temperature adjustment)
  noiseReduction: number; // 0 to 100
}

export interface ScannerPage {
  id: string;
  file: File | null;
  originalUrl: string;
  croppedUrl: string; // warped and adjusted image URL
  cropCorners: CropCorners;
  rotation: number; // 0, 90, 180, 270
  filter: string; // 'original', 'auto', 'document', 'bw', 'grayscale', 'highcontrast', 'receipt', 'book', 'magazine', 'colorboost', 'cleanpaper'
  adjustments: Adjustments;
  ocrText: string | null;
  ocrProgress: number;
  isOcrRunning: boolean;
  isOcrError: boolean;
  width: number;
  height: number;
  aiEnhancedUrl?: string | null;
  isAiProcessing?: boolean;
}

export interface ExportOptions {
  pageSize: "a4" | "letter" | "legal" | "original";
  quality: "high" | "balanced" | "compressed";
  margin: "none" | "small" | "medium" | "large";
}

interface ScannerState {
  pages: ScannerPage[];
  currentPageId: string | null;
  zoom: number; // 100 = 100%
  enableOcr: boolean;
  exportFormat: "pdf-high" | "pdf-compressed" | "jpg" | "png";
  isProcessing: boolean;
  processingMessage: string;
  isSettingsOpen: boolean;

  // Actions
  addPages: (files: File[]) => void;
  addPageFromUrl: (url: string, file: File | null) => void;
  removePage: (id: string) => void;
  duplicatePage: (id: string) => void;
  setCurrentPage: (id: string | null) => void;
  updatePageCorners: (id: string, corners: Partial<CropCorners>) => void;
  updatePageFilter: (id: string, filter: string) => void;
  updatePageAdjustments: (id: string, adjustments: Partial<Adjustments>) => void;
  updatePageRotation: (id: string, direction: "left" | "right") => void;
  updatePageCroppedUrl: (id: string, url: string) => void;
  reorderPages: (activeId: string, overId: string) => void;
  setZoom: (zoom: number) => void;
  setEnableOcr: (enable: boolean) => void;
  setExportFormat: (format: "pdf-high" | "pdf-compressed" | "jpg" | "png") => void;
  setIsProcessing: (processing: boolean, message?: string) => void;
  updatePageOcr: (id: string, updates: Partial<Pick<ScannerPage, "ocrText" | "ocrProgress" | "isOcrRunning" | "isOcrError">>) => void;
  updatePage: (id: string, updates: Partial<ScannerPage>) => void;
  toggleSettingsOpen: () => void;
  resetWorkspace: () => void;
}

const DEFAULT_CORNERS: CropCorners = {
  topLeft: { x: 0.05, y: 0.05 },
  topRight: { x: 0.95, y: 0.05 },
  bottomRight: { x: 0.95, y: 0.95 },
  bottomLeft: { x: 0.05, y: 0.95 },
};

const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  sharpness: 0,
  exposure: 0,
  saturation: 0,
  whiteBalance: 0,
  noiseReduction: 0,
};

export const useScannerStore = create<ScannerState>((set) => ({
  pages: [],
  currentPageId: null,
  zoom: 85,
  enableOcr: true,
  exportFormat: "pdf-high",
  isProcessing: false,
  processingMessage: "",
  isSettingsOpen: false,

  addPages: (files) => {
    const newPages: ScannerPage[] = files.map((file) => {
      const id = Math.random().toString(36).substring(7);
      const url = URL.createObjectURL(file);
      return {
        id,
        file,
        originalUrl: url,
        croppedUrl: url, // Initial cropped URL is just the original
        cropCorners: { ...DEFAULT_CORNERS },
        rotation: 0,
        filter: "original",
        adjustments: { ...DEFAULT_ADJUSTMENTS },
        ocrText: null,
        ocrProgress: 0,
        isOcrRunning: false,
        isOcrError: false,
        width: 0,
        height: 0,
      };
    });

    set((state) => {
      const updatedPages = [...state.pages, ...newPages];
      return {
        pages: updatedPages,
        currentPageId: state.currentPageId || newPages[0]?.id || null,
      };
    });
  },

  addPageFromUrl: (url, file) => {
    const id = Math.random().toString(36).substring(7);
    const newPage: ScannerPage = {
      id,
      file,
      originalUrl: url,
      croppedUrl: url,
      cropCorners: { ...DEFAULT_CORNERS },
      rotation: 0,
      filter: "original",
      adjustments: { ...DEFAULT_ADJUSTMENTS },
      ocrText: null,
      ocrProgress: 0,
      isOcrRunning: false,
      isOcrError: false,
      width: 0,
      height: 0,
    };

    set((state) => ({
      pages: [...state.pages, newPage],
      currentPageId: state.currentPageId || id,
    }));
  },

  removePage: (id) => {
    set((state) => {
      const filtered = state.pages.filter((p) => p.id !== id);
      let nextSelected = state.currentPageId;
      if (state.currentPageId === id) {
        nextSelected = filtered.length > 0 ? filtered[0].id : null;
      }
      return {
        pages: filtered,
        currentPageId: nextSelected,
      };
    });
  },

  duplicatePage: (id) => {
    set((state) => {
      const target = state.pages.find((p) => p.id === id);
      if (!target) return {};
      const newId = Math.random().toString(36).substring(7);
      const duplicate: ScannerPage = {
        ...target,
        id: newId,
        ocrText: null, // Reset OCR for duplicated page
        ocrProgress: 0,
        isOcrRunning: false,
        isOcrError: false,
      };
      const idx = state.pages.findIndex((p) => p.id === id);
      const updated = [...state.pages];
      updated.splice(idx + 1, 0, duplicate);
      return {
        pages: updated,
        currentPageId: newId,
      };
    });
  },

  setCurrentPage: (id) => set({ currentPageId: id }),

  updatePageCorners: (id, corners) => {
    set((state) => ({
      pages: state.pages.map((p) =>
        p.id === id
          ? { ...p, cropCorners: { ...p.cropCorners, ...corners }, aiEnhancedUrl: null, isAiProcessing: false }
          : p
      ),
    }));
  },

  updatePageFilter: (id, filter) => {
    set((state) => ({
      pages: state.pages.map((p) =>
        p.id === id ? { ...p, filter } : p
      ),
    }));
  },

  updatePageAdjustments: (id, newAdjustments) => {
    set((state) => ({
      pages: state.pages.map((p) =>
        p.id === id
          ? { ...p, adjustments: { ...p.adjustments, ...newAdjustments } }
          : p
      ),
    }));
  },

  updatePageRotation: (id, direction) => {
    set((state) => ({
      pages: state.pages.map((p) => {
        if (p.id !== id) return p;
        let rotation = p.rotation;
        if (direction === "right") {
          rotation = (rotation + 90) % 360;
        } else {
          rotation = (rotation - 90 + 360) % 360;
        }
        return { ...p, rotation, aiEnhancedUrl: null, isAiProcessing: false };
      }),
    }));
  },

  updatePageCroppedUrl: (id, url) => {
    set((state) => ({
      pages: state.pages.map((p) =>
        p.id === id ? { ...p, croppedUrl: url } : p
      ),
    }));
  },

  reorderPages: (activeId, overId) => {
    set((state) => {
      const oldIndex = state.pages.findIndex((p) => p.id === activeId);
      const newIndex = state.pages.findIndex((p) => p.id === overId);
      if (oldIndex === -1 || newIndex === -1) return {};

      const updated = [...state.pages];
      const [removed] = updated.splice(oldIndex, 1);
      updated.splice(newIndex, 0, removed);

      return { pages: updated };
    });
  },

  setZoom: (zoom) => set({ zoom }),
  setEnableOcr: (enable) => set({ enableOcr: enable }),
  setExportFormat: (format) => set({ exportFormat: format }),
  setIsProcessing: (processing, message = "") =>
    set({ isProcessing: processing, processingMessage: message }),

  updatePageOcr: (id, updates) => {
    set((state) => ({
      pages: state.pages.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    }));
  },

  updatePage: (id, updates) => {
    set((state) => ({
      pages: state.pages.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    }));
  },

  toggleSettingsOpen: () => set((state) => ({ isSettingsOpen: !state.isSettingsOpen })),

  resetWorkspace: () => {
    // Revoke object URLs to prevent memory leaks
    useScannerStore.getState().pages.forEach((p) => {
      if (p.originalUrl.startsWith("blob:")) {
        URL.revokeObjectURL(p.originalUrl);
      }
      if (p.croppedUrl.startsWith("blob:") && p.croppedUrl !== p.originalUrl) {
        URL.revokeObjectURL(p.croppedUrl);
      }
    });
    set({
      pages: [],
      currentPageId: null,
      zoom: 85,
      enableOcr: true,
      exportFormat: "pdf-high",
      isProcessing: false,
      processingMessage: "",
    });
  },
}));
