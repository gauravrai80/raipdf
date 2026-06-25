"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { 
  Type, FileDown, ArrowLeft, Image as ImageIcon, 
  MousePointerClick, Highlighter, PenLine, Shapes, 
  ZoomIn, ZoomOut, Maximize2, Sparkles, Sliders, FileText,
  Save, Download, Trash2, Eye, ChevronLeft, ChevronRight
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { AppButton } from "@/components/ui/AppButton";
import { recordHistory } from "@/lib/utils";

export default function EditPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [xPos, setXPos] = useState("50");
  const [yPos, setYPos] = useState("50");
  const [fontSize, setFontSize] = useState("24");
  const [fontColor, setFontColor] = useState("#000000");
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>("");

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
    }
  };

  const handleEdit = async () => {
    if (!file || !text) {
      toast.error("Please provide a file and text to add.");
      return;
    }

    try {
      setIsProcessing(true);
      const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      
      const pages = pdfDoc.getPages();
      const firstPage = pages[0];
      const { width, height } = firstPage.getSize();

      const x = (parseFloat(xPos) / 100) * width;
      // Invert Y because pdf-lib origin is bottom-left, but CSS is top-left
      const y = height - ((parseFloat(yPos) / 100) * height);

      // Convert hex color to rgb
      const r = parseInt(fontColor.slice(1, 3), 16) / 255;
      const g = parseInt(fontColor.slice(3, 5), 16) / 255;
      const b = parseInt(fontColor.slice(5, 7), 16) / 255;

      firstPage.drawText(text, {
        x: x,
        y: y,
        size: parseFloat(fontSize),
        font: helveticaFont,
        color: rgb(r, g, b),
      });

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      setOutputUrl(url);
      setOutputFileName(file.name.replace(".pdf", "_edited.pdf"));
      toast.success("Changes saved successfully!");
      recordHistory("Edit PDF");
    } catch (error) {
      console.error(error);
      toast.error("Failed to edit PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setText("");
    setOutputUrl(null);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-background overflow-hidden relative -mt-16 font-sans">
      {/* Editor Header */}
      <header className="bg-card border-b border-border h-16 flex items-center justify-between px-6 shrink-0 z-50">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" className="rounded-full hover:bg-secondary">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </Button>
          </Link>
          <div className="h-5 w-px bg-border"></div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground truncate max-w-xs">
              {file ? file.name : "RaiPDF Editor"}
            </span>
            <span className="text-[11px] text-muted-foreground font-mono">
              {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB • Edit Mode` : "No document loaded"}
            </span>
          </div>
        </div>

        {file && (
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              onClick={reset}
              className="text-xs"
            >
              Change File
            </Button>
            {outputUrl ? (
              <Button 
                variant="default"
                className="shadow-md shadow-primary/10 gap-2 text-xs"
                render={<a href={outputUrl} download={outputFileName} />}
              >
                <Download className="w-4 h-4" />
                <span>Export PDF</span>
              </Button>
            ) : (
              <Button 
                onClick={handleEdit} 
                disabled={isProcessing || !text}
                className="shadow-md shadow-primary/10 gap-2 text-xs"
              >
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </Button>
            )}
          </div>
        )}
      </header>

      {!file ? (
        <div className="flex-1 flex items-center justify-center p-8 bg-secondary/30">
          <div className="w-full max-w-2xl text-center space-y-6">
            <h2 className="text-2xl font-bold text-foreground">Upload your document to begin</h2>
            <UploadZone 
              onUpload={handleUpload} 
              maxFiles={1} 
              title="Upload PDF to edit"
              description="Drag and drop or click to upload."
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden">
          
          {/* Left Sidebar - Page Previews */}
          <aside className="w-52 bg-card border-r border-border flex flex-col shrink-0 z-30">
            <div className="p-4 border-b border-border bg-secondary/30 flex justify-between items-center">
              <span className="text-xs font-semibold text-foreground uppercase tracking-wider font-mono">Pages</span>
              <FileText className="w-4 h-4 text-muted-foreground" />
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-card">
              <div className="relative cursor-pointer group">
                <div className="w-full aspect-[1/1.4] bg-secondary rounded-lg border-2 border-primary p-2 flex flex-col gap-1.5 shadow-sm">
                  <div className="w-3/4 h-3 bg-muted rounded"></div>
                  <div className="w-full h-1.5 bg-muted rounded"></div>
                  <div className="w-5/6 h-1.5 bg-muted rounded"></div>
                  {/* Bounding box display in preview */}
                  {text && (
                    <div 
                      className="border border-primary bg-primary/10 rounded-sm p-0.5 text-[4px] truncate text-primary font-bold"
                      style={{
                        marginTop: `${yPos}%`,
                        marginLeft: `${xPos}%`,
                        width: "fit-content"
                      }}
                    >
                      {text}
                    </div>
                  )}
                </div>
                <p className="text-center text-xs font-mono font-bold text-primary mt-2">Page 1</p>
              </div>
            </div>
          </aside>

          {/* Center Workspace Canvas */}
          <main className="flex-1 bg-secondary/40 flex flex-col relative overflow-hidden">
            {/* Toolbar */}
            <div className="h-12 border-b border-border bg-card flex items-center justify-center gap-1.5 px-4">
              <div className="flex items-center gap-1 bg-secondary p-1 rounded-lg border border-border">
                <button className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors">
                  <MousePointerClick className="w-4.5 h-4.5" />
                </button>
                <div className="w-px h-4 bg-border"></div>
                <button className="w-8 h-8 rounded-md flex items-center justify-center text-primary bg-card shadow-sm">
                  <Type className="w-4.5 h-4.5" />
                </button>
                <button className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors">
                  <ImageIcon className="w-4.5 h-4.5" />
                </button>
                <button className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors">
                  <PenLine className="w-4.5 h-4.5" />
                </button>
                <button className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors">
                  <Highlighter className="w-4.5 h-4.5" />
                </button>
                <button className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors">
                  <Shapes className="w-4.5 h-4.5" />
                </button>
              </div>

              <div className="flex items-center gap-1 bg-secondary p-1 rounded-lg border border-border">
                <button className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground">
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono px-2 text-foreground font-semibold">100%</span>
                <button className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground">
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Document Canvas Wrapper */}
            <div className="flex-1 overflow-auto p-8 flex items-start justify-center">
              <div className="relative bg-white dark:bg-zinc-950 w-[720px] min-h-[960px] rounded-lg border border-border shadow-[0_4px_24px_-4px_rgba(0,0,0,0.04),0_16px_48px_-12px_rgba(0,0,0,0.06)] overflow-hidden origin-top select-none">
                
                {/* Canvas Bounding Page */}
                <div className="p-16 text-foreground text-left relative h-full">
                  <div className="flex justify-between items-start mb-12 border-b border-border pb-6">
                    <div>
                      <h2 className="text-3xl font-extrabold tracking-tight text-foreground">Q3 Financial Report</h2>
                      <p className="text-sm text-muted-foreground font-medium mt-1">Fiscal Year 2024</p>
                    </div>
                    <div className="w-24 h-10 bg-secondary rounded flex items-center justify-center text-xs font-bold text-muted-foreground">
                      LOGO
                    </div>
                  </div>

                  <p className="text-sm text-foreground mb-8 leading-relaxed">
                    This document provides a comprehensive overview of the financial performance for the third quarter of 2024. The results indicate a strong recovery in core markets, driven by strategic initiatives implemented in Q1 and Q2.
                  </p>

                  <div className="grid grid-cols-2 gap-8 mb-12">
                    <div className="space-y-2">
                      <h3 className="text-base font-bold">Revenue Highlights</h3>
                      <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1.5">
                        <li>Overall revenue increased by 15% YoY.</li>
                        <li>Enterprise software segment grew 22%.</li>
                        <li>Service revenue remained stable.</li>
                      </ul>
                    </div>
                    <div className="bg-secondary p-5 border border-border rounded-xl">
                      <h3 className="text-sm font-bold text-primary">Key Takeaway</h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">Operating margins improved significantly due to cost optimization and automated workflows.</p>
                    </div>
                  </div>

                  {/* Interactive Floating Bounding Box for Added Text */}
                  {text && (
                    <motion.div 
                      drag
                      dragMomentum={false}
                      className="absolute p-2 border-2 border-primary bg-primary/5 rounded-lg flex items-center justify-center cursor-move z-30"
                      style={{
                        top: `${yPos}%`,
                        left: `${xPos}%`,
                        fontSize: `${fontSize}px`,
                        color: fontColor,
                        fontFamily: "sans-serif",
                        transform: "translate(-50%, -50%)"
                      }}
                    >
                      <span>{text}</span>
                      <div className="absolute top-1 right-1 bg-primary text-white text-[8px] uppercase font-mono font-bold px-1 rounded-sm scale-75">
                        Active annotation
                      </div>
                      
                      {/* Resize handles mocks */}
                      <div className="absolute -top-1 -left-1 w-2 h-2 bg-card border border-primary rounded-full"></div>
                      <div className="absolute -top-1 -right-1 w-2 h-2 bg-card border border-primary rounded-full"></div>
                      <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-card border border-primary rounded-full"></div>
                      <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-card border border-primary rounded-full"></div>
                    </motion.div>
                  )}

                  <p className="text-sm text-foreground mt-12 leading-relaxed">
                    Heading into the final quarter, we expect to maintain the current momentum. The launch of the new AI-driven analytics suite is anticipated to drive further adoption among enterprise clients.
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Floating Canvas Navigation Controls */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-card/95 backdrop-blur border border-border px-4 py-2 rounded-full shadow-lg flex items-center gap-4 z-40 text-sm">
              <button className="text-muted-foreground hover:text-foreground">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="font-mono font-bold text-foreground">Page 1 of 12</span>
              <button className="text-muted-foreground hover:text-foreground">
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </main>

          {/* Right Sidebar Properties Panel */}
          <aside className="w-[300px] bg-card border-l border-border flex flex-col shrink-0 z-30">
            <div className="p-4 border-b border-border bg-secondary/30 flex justify-between items-center">
              <span className="text-xs font-semibold text-foreground flex items-center gap-2 uppercase tracking-wider font-mono">
                <Sliders className="w-4 h-4 text-primary" />
                Text Properties
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              
              {/* Text Input */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground">Text Annotation Content</label>
                <textarea 
                  placeholder="Enter text annotation here..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={3}
                  className="w-full bg-secondary border border-input rounded-lg p-3 text-sm focus:border-primary outline-none focus:ring-2 focus:ring-primary/25 transition-all text-foreground resize-none"
                />
              </div>

              <div className="h-px bg-border w-full"></div>

              {/* Coordinates Setting */}
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase font-mono mb-3">Placement Coordinates</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-muted-foreground">Horizontal X (%)</label>
                    <input 
                      type="number"
                      min="0" max="100"
                      value={xPos}
                      onChange={(e) => setXPos(e.target.value)}
                      className="w-full bg-secondary border border-input rounded-lg px-3 py-2 text-sm focus:border-primary outline-none text-foreground font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-muted-foreground">Vertical Y (%)</label>
                    <input 
                      type="number"
                      min="0" max="100"
                      value={yPos}
                      onChange={(e) => setYPos(e.target.value)}
                      className="w-full bg-secondary border border-input rounded-lg px-3 py-2 text-sm focus:border-primary outline-none text-foreground font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="h-px bg-border w-full"></div>

              {/* Formatting */}
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase font-mono mb-3">Formatting Options</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-muted-foreground">Font Size (px)</label>
                    <input 
                      type="number"
                      min="12" max="72"
                      value={fontSize}
                      onChange={(e) => setFontSize(e.target.value)}
                      className="w-full bg-secondary border border-input rounded-lg px-3 py-2 text-sm focus:border-primary outline-none text-foreground font-mono"
                    />
                  </div>
                  <div className="space-y-1.5 flex flex-col justify-end">
                    <label className="text-[11px] text-muted-foreground mb-1">Color</label>
                    <div className="flex items-center gap-2 border border-input bg-secondary rounded-lg px-2 py-1 h-9">
                      <input 
                        type="color"
                        value={fontColor}
                        onChange={(e) => setFontColor(e.target.value)}
                        className="w-6 h-6 border-0 cursor-pointer p-0 bg-transparent shrink-0"
                      />
                      <span className="text-xs font-mono truncate text-foreground">{fontColor.toUpperCase()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Assist Promo Box */}
              <div className="h-px bg-border w-full mt-4"></div>
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-primary flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 fill-current" />
                  <span>AI Assist</span>
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Select text nodes or highlights on the PDF canvas to summarize, rewrite, or analyze sentiments.
                </p>
                <AppButton variant="secondary" size="sm" className="w-full text-xs" disabled>
                  Rewrite Content
                </AppButton>
              </div>

            </div>
          </aside>

        </div>
      )}
    </div>
  );
}
