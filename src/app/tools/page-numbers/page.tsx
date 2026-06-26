"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Hash, FileDown, ArrowLeft, Loader2, Settings2, Sparkles } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { recordHistory } from "@/lib/utils";

const POSITIONS = [
  { id: "top-left", label: "Top Left" },
  { id: "top-center", label: "Top Center" },
  { id: "top-right", label: "Top Right" },
  { id: "bottom-left", label: "Bottom Left" },
  { id: "bottom-center", label: "Bottom Center" },
  { id: "bottom-right", label: "Bottom Right" },
];

const PRESETS = [
  { id: "{n}", label: "Simple number (1, 2, 3)" },
  { id: "Page {n}", label: "Page with number (Page 1, Page 2)" },
  { id: "Page {n} of {m}", label: "Page X of Y (Page 1 of 10)" },
];

export default function PageNumbersPage() {
  const [file, setFile] = useState<File | null>(null);
  const [position, setPosition] = useState("bottom-right");
  const [format, setFormat] = useState("{n}");
  const [startNum, setStartNum] = useState("1");
  const [fontSize, setFontSize] = useState("12");
  const [color, setColor] = useState("#000000");
  const [pagesMode, setPagesMode] = useState<"all" | "custom">("all");
  const [pagesRange, setPagesRange] = useState("1-");
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState("");

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
    }
  };

  const handleApply = async () => {
    if (!file) return;

    try {
      setIsProcessing(true);

      const formData = new FormData();
      formData.append("file", file);
      formData.append("position", position);
      formData.append("format", format);
      formData.append("startNum", startNum);
      formData.append("fontSize", fontSize);
      formData.append("color", color);
      formData.append("pages", pagesMode === "all" ? "all" : pagesRange);

      const response = await fetch("/api/pdf/page-numbers", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      setOutputUrl(url);
      setOutputFileName(file.name.replace(/\.[^/.]+$/, "") + "-numbered.pdf");
      toast.success("Page numbers added successfully!");
      recordHistory("Add Page Numbers");
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : undefined;
      toast.error(errorMessage || "Failed to add page numbers.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setOutputUrl(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in p-4 sm:p-6 lg:p-8">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Hash className="w-8 h-8 text-purple-500" />
            Add Page Numbers
          </h1>
          <p className="text-muted-foreground mt-1">
            Number your PDF pages automatically for professional layouts.
          </p>
        </div>
      </div>

      {!file ? (
        <UploadZone
          onUpload={handleUpload}
          maxFiles={1}
          title="Upload PDF to Add Page Numbers"
          description="Drag & drop your PDF file here"
        />
      ) : !outputUrl ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-3xl p-6 sm:p-8 space-y-8"
        >
          {/* File summary */}
          <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50">
            <div className="flex items-center gap-3 text-left">
              <Hash className="w-6 h-6 text-purple-500" />
              <div>
                <p className="font-medium truncate max-w-[200px] sm:max-w-xs">{file.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={reset} disabled={isProcessing}>
              Change File
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Position Picker & Layout Preview */}
            <div className="space-y-4">
              <label className="text-sm font-semibold flex items-center gap-1.5 text-foreground">
                <Settings2 className="w-4 h-4 text-purple-500" />
                Select Position
              </label>
              
              <div className="grid grid-cols-3 gap-2">
                {POSITIONS.map((pos) => (
                  <button
                    key={pos.id}
                    onClick={() => setPosition(pos.id)}
                    className={`p-3 text-xs rounded-xl border transition-all text-center ${
                      position === pos.id
                        ? "border-purple-500 bg-purple-500/10 text-purple-600 dark:text-purple-400 font-semibold"
                        : "border-border hover:border-muted-foreground/30 text-muted-foreground"
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>

              {/* Visual mini-page preview */}
              <div className="relative aspect-[1/1.3] w-full max-w-[180px] mx-auto bg-card border border-border rounded-xl shadow-inner p-3 flex flex-col justify-between select-none">
                {/* Top slots */}
                <div className="flex justify-between text-[8px] font-mono text-purple-500 h-3">
                  <span className={position === "top-left" ? "opacity-100 font-bold bg-purple-500/20 px-1 rounded" : "opacity-20"}>1</span>
                  <span className={position === "top-center" ? "opacity-100 font-bold bg-purple-500/20 px-1 rounded" : "opacity-20"}>1</span>
                  <span className={position === "top-right" ? "opacity-100 font-bold bg-purple-500/20 px-1 rounded" : "opacity-20"}>1</span>
                </div>
                {/* Skeleton content */}
                <div className="space-y-2 py-4 flex-1 flex flex-col justify-center">
                  <div className="h-1.5 bg-muted/40 rounded w-full"></div>
                  <div className="h-1.5 bg-muted/40 rounded w-5/6"></div>
                  <div className="h-1.5 bg-muted/40 rounded w-4/6"></div>
                </div>
                {/* Bottom slots */}
                <div className="flex justify-between text-[8px] font-mono text-purple-500 h-3">
                  <span className={position === "bottom-left" ? "opacity-100 font-bold bg-purple-500/20 px-1 rounded" : "opacity-20"}>1</span>
                  <span className={position === "bottom-center" ? "opacity-100 font-bold bg-purple-500/20 px-1 rounded" : "opacity-20"}>1</span>
                  <span className={position === "bottom-right" ? "opacity-100 font-bold bg-purple-500/20 px-1 rounded" : "opacity-20"}>1</span>
                </div>
              </div>
            </div>

            {/* Form Settings */}
            <div className="space-y-6">
              {/* Presets and Custom Format */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-foreground">Number Format</label>
                <div className="space-y-2">
                  {PRESETS.map((preset) => (
                    <label
                      key={preset.id}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        format === preset.id
                          ? "border-purple-500 bg-purple-500/5 text-purple-600 dark:text-purple-400"
                          : "border-border hover:bg-muted/20"
                      }`}
                    >
                      <input
                        type="radio"
                        name="preset"
                        checked={format === preset.id}
                        onChange={() => setFormat(preset.id)}
                        className="text-purple-500 focus:ring-purple-500"
                      />
                      <span className="text-sm font-medium">{preset.label}</span>
                    </label>
                  ))}
                  <div className="pt-1">
                    <label className="text-xs text-muted-foreground ml-1">Custom Format Template</label>
                    <Input
                      value={format}
                      onChange={(e) => setFormat(e.target.value)}
                      placeholder="e.g. Page {n} of {m}"
                      className="h-10 mt-1"
                    />
                    <p className="text-[10px] text-muted-foreground mt-1 ml-1">
                      Use <code className="font-mono bg-muted/65 px-1 rounded">{`{n}`}</code> for current page and <code className="font-mono bg-muted/65 px-1 rounded">{`{m}`}</code> for total pages.
                    </p>
                  </div>
                </div>
              </div>

              {/* Start Num, Size, Color */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-foreground">Start Number</label>
                  <Input
                    type="number"
                    min="1"
                    value={startNum}
                    onChange={(e) => setStartNum(e.target.value)}
                    className="h-10"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-foreground">Font Size (px)</label>
                  <Input
                    type="number"
                    min="6"
                    max="36"
                    value={fontSize}
                    onChange={(e) => setFontSize(e.target.value)}
                    className="h-10"
                  />
                </div>
              </div>

              {/* Color picker */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground">Text Color</label>
                <div className="flex items-center gap-3 border border-border bg-secondary/20 rounded-xl px-3 h-10">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-7 h-7 border-0 cursor-pointer p-0 bg-transparent shrink-0"
                  />
                  <span className="text-sm font-mono uppercase text-foreground">{color}</span>
                </div>
              </div>

              {/* Page Range Mode */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Apply to Pages</label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={pagesMode === "all" ? "default" : "outline"}
                    onClick={() => setPagesMode("all")}
                    className="flex-1 text-xs"
                    size="sm"
                  >
                    All Pages
                  </Button>
                  <Button
                    type="button"
                    variant={pagesMode === "custom" ? "default" : "outline"}
                    onClick={() => setPagesMode("custom")}
                    className="flex-1 text-xs"
                    size="sm"
                  >
                    Custom Range
                  </Button>
                </div>
                {pagesMode === "custom" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="pt-2"
                  >
                    <Input
                      value={pagesRange}
                      onChange={(e) => setPagesRange(e.target.value)}
                      placeholder="e.g. 1-5, 8, 10-"
                      className="h-10"
                    />
                    <p className="text-[10px] text-muted-foreground mt-1 ml-1">
                      Comma separated page numbers or ranges (e.g., "2-5" or "3-" to number page 3 to end).
                    </p>
                  </motion.div>
                )}
              </div>
            </div>
          </div>

          <Button
            className="w-full h-12 text-base font-semibold shadow-md shadow-purple-500/10"
            size="lg"
            onClick={handleApply}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Adding Page Numbers...
              </>
            ) : (
              <>
                <Hash className="w-5 h-5 mr-2" />
                Number Pages
              </>
            )}
          </Button>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-panel rounded-3xl p-12 text-center space-y-6 flex flex-col items-center"
        >
          <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
            <FileDown className="w-10 h-10 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold">Your PDF is ready!</h2>
          <p className="text-muted-foreground">
            Page numbers have been successfully added to your document.
          </p>

          <div className="flex gap-4 mt-8">
            <a href={outputUrl} download={outputFileName}>
              <Button size="lg" className="min-w-[200px]">
                Download PDF
              </Button>
            </a>
            <Button size="lg" variant="outline" onClick={reset}>
              Process Another
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
