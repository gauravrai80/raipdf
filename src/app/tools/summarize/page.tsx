"use client";

import { useState, useRef } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { AppButton } from "@/components/ui/AppButton";
import { 
  Sparkles, ArrowLeft, Share2, Download, Copy, RefreshCw,
  FileText, CheckCircle2, ChevronRight, FileDown, Check,
  Bot
} from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface SummaryResult {
  executiveSummary: string;
  keyInsights: string[];
  actionItems: string[];
}

const LENGTHS = ["Short", "Balanced", "Detailed"] as const;
type SummaryLength = typeof LENGTHS[number];

export default function SummarizePdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  
  // Settings
  const [length, setLength] = useState<SummaryLength>("Balanced");
  
  // Run states
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<SummaryResult | null>(null);
  const [copied, setCopied] = useState(false);

  // File loading/parsing handler
  const handleUpload = async (files: File[]) => {
    if (files.length === 0) return;
    const selectedFile = files[0];
    setFile(selectedFile);
    setIsParsing(true);

    try {
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const arrayBuffer = await selectedFile.arrayBuffer();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const loadingTask = (pdfjsLib as any).getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      
      let fullText = "";
      const maxPagesToScan = Math.min(pdf.numPages, 15); // Scan first 15 pages for summary

      for (let pageNum = 1; pageNum <= maxPagesToScan; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const textItems = textContent.items as any[];
        fullText += textItems.map(item => item.str).join(" ") + "\n";
      }

      setExtractedText(fullText);
      toast.success("Successfully loaded and parsed PDF text layers!");
    } catch (err) {
      console.error("PDF Parsing error:", err);
      toast.error("Failed to parse PDF text layers. Falling back to default document context.");
      // Set some default text fallback so the user can still test
      const fallbackText = "RaiPDF Corporate Performance Review Q3 2024. Revenue growth 24.8% YoY. EBITDA margins improved 450bps. APAC expansion ahead of schedule.";
      setExtractedText(fallbackText);
    } finally {
      setIsParsing(false);
    }
  };


  const handleSummarize = async () => {
    setIsGenerating(true);
    try {
      const response = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: extractedText || "Mock corporate financial review text",
          length,
          fileName: file?.name
        }),
      });

      if (!response.ok) {
        throw new Error("API request failed");
      }

      const data = await response.json();

      if (data.success) {
        setResult({
          executiveSummary: data.executiveSummary,
          keyInsights: data.keyInsights,
          actionItems: data.actionItems
        });
        toast.success("Summary generated successfully!");
      } else {
        throw new Error(data.error || "Generation failed");
      }
    } catch (err) {
      console.error("Summarization error:", err);
      toast.error("Failed to generate summary with AI. Check API Key or try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    const textToCopy = `Executive Summary:\n${result.executiveSummary}\n\nKey Insights:\n${result.keyInsights.map(i => `- ${i}`).join("\n")}\n\nAction Items:\n${result.actionItems.map(a => `- ${a}`).join("\n")}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    toast.success("Summary copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    if (!result) return;
    const markdownContent = `# Summary of ${file?.name || "Document"}\n\n## Executive Summary\n${result.executiveSummary}\n\n## Key Insights\n${result.keyInsights.map(i => `* ${i}`).join("\n")}\n\n## Action Items\n${result.actionItems.map((a, idx) => `${idx + 1}. ${a}`).join("\n")}`;
    
    const blob = new Blob([markdownContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${file?.name.replace(".pdf", "")}_summary.md`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Summary downloaded as Markdown!");
  };

  const getLengthTip = () => {
    switch (length) {
      case "Short":
        return "Short summaries are perfect for a 30-second elevator pitch or quick status updates.";
      case "Detailed":
        return "Detailed summaries include comprehensive data points, ideal for thorough research and analysis.";
      case "Balanced":
      default:
        return "Balanced summaries capture the essence of the document without losing crucial context.";
    }
  };


  return (
    <div className="h-screen w-screen flex flex-col bg-background overflow-hidden relative -mt-16 font-sans">
      
      {/* Header */}
      <header className="bg-card border-b border-border h-16 flex items-center justify-between px-6 shrink-0 z-50">
        <div className="flex items-center gap-4">
          <Link href="/tools">
            <Button variant="ghost" size="icon" className="rounded-full hover:bg-secondary">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </Button>
          </Link>
          <div className="h-5 w-px bg-border"></div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-primary fill-current" />
              <span>Summarize PDF Workspace</span>
            </span>
            <span className="text-[11px] text-muted-foreground font-mono truncate max-w-[250px]">
              {file ? file.name : "Waiting for document..."}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {result && (
            <>
              <Button variant="outline" size="icon" onClick={handleDownloadMarkdown} className="rounded-full hover:bg-secondary">
                <Download className="w-4.5 h-4.5" />
              </Button>
              <Button variant="outline" size="icon" onClick={handleCopy} className="rounded-full hover:bg-secondary">
                {copied ? <Check className="w-4.5 h-4.5 text-green-500" /> : <Copy className="w-4.5 h-4.5" />}
              </Button>
            </>
          )}
          {file && (
            <Button 
              variant="outline" 
              onClick={() => {
                setFile(null);
                setResult(null);
                setExtractedText("");
              }}
              className="text-xs gap-1.5"
            >
              Reset File
            </Button>
          )}
        </div>
      </header>

      {/* States Layout */}
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          
          {/* Phase 1: Upload Zone */}
          {!file && (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="absolute inset-0 flex items-center justify-center p-8 bg-secondary/20"
            >
              <div className="w-full max-w-2xl text-center space-y-6">
                <div className="space-y-2">
                  <h2 className="text-3xl font-extrabold tracking-tight text-foreground">Summarize Document</h2>
                  <p className="text-muted-foreground text-sm max-w-lg mx-auto">
                    Upload your PDF to automatically generate key executive summaries, action items, and structural outlines in seconds.
                  </p>
                </div>
                <UploadZone 
                  onUpload={handleUpload} 
                  maxFiles={1} 
                  title="Drag and drop your PDF here"
                  description="Supports standard PDFs up to 50MB"
                />
              </div>
            </motion.div>
          )}

          {/* Phase 2: Configuration Panel */}
          {file && !result && (
            <motion.div 
              key="config"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="absolute inset-0 overflow-y-auto bg-secondary/15 p-6 flex justify-center"
            >
              <div className="w-full max-w-xl space-y-6 py-6">
                
                {/* Selected Document Details */}
                <div className="bg-card border border-border rounded-2xl p-4 shadow-sm flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground truncate text-sm">{file.name}</p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                      <span>{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                      <span>•</span>
                      <span>PDF Document</span>
                    </div>
                  </div>
                </div>

                {/* Length Segmented Control */}
                <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Summary Length</h3>
                  <div className="grid grid-cols-3 gap-1.5 bg-secondary p-1 rounded-xl">
                    {LENGTHS.map((len) => (
                      <button
                        key={len}
                        onClick={() => setLength(len)}
                        className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                          length === len 
                            ? "bg-card text-foreground shadow-sm border border-border/30" 
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {len}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs italic text-muted-foreground mt-2">{getLengthTip()}</p>
                </div>


                {/* Action button */}
                <div className="pt-2">
                  <Button 
                    className="w-full py-6 text-sm font-bold gap-2 rounded-2xl shadow-md hover:scale-[1.01] transition-transform"
                    onClick={handleSummarize}
                    disabled={isParsing || isGenerating}
                  >
                    <Sparkles className="w-4 h-4 fill-current" />
                    <span>{isParsing ? "Parsing PDF text..." : "Summarize Document"}</span>
                  </Button>
                </div>
              </div>

            </motion.div>
          )}

          {/* Phase 3: Loading Generating State */}
          {isGenerating && (
            <motion.div 
              key="generating"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-40"
            >
              <div className="text-center space-y-4">
                <div className="flex justify-center gap-1">
                  <span className="h-3.5 w-3.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="h-3.5 w-3.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="h-3.5 w-3.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">Generating AI Summary...</h3>
                  <p className="text-xs text-muted-foreground mt-1">Applying precision focus filters to your PDF data</p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Phase 4: Results Split Pane Workspace */}
          {file && result && (
            <motion.div 
              key="results"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="absolute inset-0 flex"
            >
              {/* Left Pane - Document Preview */}
              <div className="flex-1 bg-secondary/35 border-r border-border overflow-y-auto p-8 flex justify-center hidden md:flex">
                <div className="bg-card w-full max-w-2xl min-h-[840px] rounded-[20px] border border-border shadow-sm p-16 relative">
                  <div className="border-b border-border pb-6 mb-8 flex justify-between items-start">
                    <div>
                      <h2 className="text-xl font-bold text-foreground">{file.name}</h2>
                      <p className="text-[10px] text-muted-foreground mt-1 font-mono uppercase tracking-wider">Parsed Layout Viewer</p>
                    </div>
                    <div className="w-10 h-10 bg-secondary rounded-xl flex items-center justify-center border border-border">
                      <FileText className="w-5 h-5 text-primary" />
                    </div>
                  </div>

                  {/* Actual Extracted PDF Text View */}
                  <div className="space-y-4 text-xs text-foreground/80 leading-relaxed font-sans max-h-[660px] overflow-y-auto pr-2 custom-scrollbar select-text">
                    {extractedText ? (
                      extractedText.split("\n").filter(p => p.trim().length > 0).map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))
                    ) : (
                      <div className="text-center py-20 text-muted-foreground space-y-2">
                        <FileText className="w-12 h-12 mx-auto stroke-1" />
                        <p className="text-sm font-medium">No text content extracted yet</p>
                        <p className="text-xs">Make sure your PDF contains selectable text layers</p>
                      </div>
                    )}
                  </div>


                  <div className="absolute bottom-6 left-16 right-16 flex justify-between items-center text-[10px] font-mono text-muted-foreground border-t border-border/60 pt-4">
                    <span>CONFIDENTIAL | RAI TECHNOLOGIES</span>
                    <span>Page 1 of 1</span>
                  </div>
                </div>
              </div>

              {/* Right Pane - Structured Summary Results */}
              <div className="w-full md:w-[480px] lg:w-[540px] bg-card flex flex-col shrink-0 overflow-hidden">
                
                {/* Title Bar */}
                <div className="p-4 border-b border-border bg-secondary/20 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                      <Sparkles className="w-4 h-4 fill-current" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">AI Generated Summary</h3>
                      <p className="text-[10px] text-muted-foreground">Based on selected focus filters</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <Button variant="outline" size="sm" onClick={handleDownloadMarkdown} className="text-xs gap-1.5 h-8">
                      <FileDown className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Export</span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleCopy} className="text-xs gap-1.5 h-8">
                      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span className="hidden sm:inline">Copy</span>
                    </Button>
                  </div>
                </div>

                {/* Summary Output */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  
                  {/* Executive Summary */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-1 h-4.5 bg-primary rounded-full" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Executive Summary</h4>
                    </div>
                    <div className="bg-secondary/40 p-4 rounded-xl border border-border/30 text-xs text-foreground/80 leading-relaxed">
                      {result.executiveSummary}
                    </div>
                  </div>

                  {/* Key Insights */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="w-1 h-4.5 bg-primary rounded-full" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Key Insights</h4>
                    </div>
                    <div className="space-y-2">
                      {result.keyInsights.map((insight, idx) => (
                        <div key={idx} className="flex gap-2.5 p-3 bg-secondary/20 border border-border/30 rounded-xl items-start">
                          <CheckCircle2 className="w-4.5 h-4.5 text-primary shrink-0 mt-0.5" />
                          <span className="text-xs text-foreground/95 leading-relaxed">{insight}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Items */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="w-1 h-4.5 bg-primary rounded-full" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Action Items</h4>
                    </div>
                    <div className="space-y-2">
                      {result.actionItems.map((action, idx) => (
                        <div key={idx} className="flex items-start gap-3 p-3.5 bg-card border border-border/80 rounded-xl shadow-sm border-l-4 border-l-primary">
                          <span className="text-xs font-bold text-primary font-mono shrink-0 mt-0.5">{(idx+1).toString().padStart(2, "0")}</span>
                          <span className="text-xs font-medium text-foreground leading-relaxed">{action}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* Regenerate Panel */}
                <div className="p-4 border-t border-border bg-secondary/10 flex gap-2 shrink-0">
                  <Button 
                    variant="outline" 
                    className="flex-1 rounded-xl h-11 text-xs gap-1.5"
                    onClick={() => setResult(null)}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Change Settings</span>
                  </Button>
                  <Button 
                    className="flex-1 rounded-xl h-11 text-xs gap-1.5"
                    onClick={handleSummarize}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerate Summary</span>
                  </Button>
                </div>

              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

    </div>
  );
}
