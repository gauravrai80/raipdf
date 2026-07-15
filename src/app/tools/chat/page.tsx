"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { AppButton } from "@/components/ui/AppButton";
import { 
  Sparkles, Send, Brain, Bot, ArrowLeft,
  ChevronLeft, ChevronRight, FileText, Download, FilePlus, Check
} from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface ChatMessage {
  sender: "user" | "ai";
  text: string;
}

export default function AiChatPage() {
  const [file, setFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([
    "Summarize this document",
    "What is the main topic of this PDF?",
    "What are the key points mentioned?"
  ]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { sender: "ai", text: "Hello! I am your RaiPDF AI Assistant. Upload your document and ask me anything about its content, formulas, or key figures." }
  ]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  // Parse PDF dynamically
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
      const maxPagesToScan = Math.min(pdf.numPages, 15); // Scan first 15 pages

      for (let pageNum = 1; pageNum <= maxPagesToScan; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const textItems = textContent.items as any[];
        fullText += textItems.map(item => item.str).join(" ") + "\n";
      }

      setExtractedText(fullText);

      setMessages([
        { sender: "ai", text: `I have successfully analyzed "${selectedFile.name}". I am ready to answer any questions or extract specific details from this document. What would you like to know?` }
      ]);
      toast.success("Document analyzed successfully!");

      // Fetch dynamic suggestions from API
      try {
        const suggRes = await fetch("/api/ai/suggestions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: fullText,
            fileName: selectedFile.name
          })
        });
        if (suggRes.ok) {
          const suggData = await suggRes.json();
          if (suggData.success && Array.isArray(suggData.suggestions)) {
            setSuggestions(suggData.suggestions);
          }
        }
      } catch (suggErr) {
        console.error("Failed to fetch suggestions:", suggErr);
      }

    } catch (err) {
      console.error("PDF Parsing error:", err);
      toast.error("Failed to parse PDF text layers. Falling back to mock assistant.");
      const fallbackText = "Mock document review context. Q3 operational highlights, balance sheet parameters.";
      setExtractedText(fallbackText);
      
      setMessages([
        { sender: "ai", text: `Loaded "${selectedFile.name}" in fallback mode. Let's chat!` }
      ]);

      // Fetch dynamic suggestions for fallback text
      try {
        const suggRes = await fetch("/api/ai/suggestions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: fallbackText,
            fileName: selectedFile.name
          })
        });
        if (suggRes.ok) {
          const suggData = await suggRes.json();
          if (suggData.success && Array.isArray(suggData.suggestions)) {
            setSuggestions(suggData.suggestions);
          }
        }
      } catch (suggErr) {
        console.error("Failed to fetch suggestions:", suggErr);
      }

    } finally {
      setIsParsing(false);
    }
  };

  const askAi = async (query: string) => {
    if (!query.trim()) return;

    const userMessage: ChatMessage = { sender: "user", text: query };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setIsThinking(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: updatedMessages,
          text: extractedText || "Mock corporate financial review text",
          fileName: file?.name
        }),
      });

      if (!response.ok) {
        throw new Error("Chat request failed");
      }

      const data = await response.json();
      if (data.success) {
        setMessages((prev) => [...prev, { sender: "ai", text: data.text }]);
      } else {
        throw new Error(data.error || "Failed to generate reply");
      }
    } catch (err) {
      console.error("Chat error:", err);
      toast.error("Failed to get response. Please try again.");
      setMessages((prev) => [...prev, { sender: "ai", text: "I apologize, but I encountered an error communicating with the AI service. Please ensure your configuration is correct and try again." }]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    askAi(input);
  };

  const reset = () => {
    setFile(null);
    setExtractedText("");
    setSuggestions([
      "Summarize this document",
      "What is the main topic of this PDF?",
      "What are the key points mentioned?"
    ]);
    setMessages([
      { sender: "ai", text: "Hello! I am your RaiPDF AI Assistant. Upload your document and ask me anything about its content." }
    ]);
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
              <span>Chat with PDF Workspace</span>
            </span>
            <span className="text-[11px] text-muted-foreground font-mono truncate max-w-[250px]">
              {file ? file.name : "Waiting for document..."}
            </span>
          </div>
        </div>

        {file && (
          <Button 
            variant="outline" 
            onClick={reset}
            className="text-xs gap-1.5"
          >
            <FilePlus className="w-4 h-4" />
            <span>New File</span>
          </Button>
        )}
      </header>

      {/* Main Area */}
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          
          {/* Phase 1: Upload View */}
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
                  <h2 className="text-3xl font-extrabold tracking-tight text-foreground">Chat with PDF</h2>
                  <p className="text-muted-foreground text-sm max-w-lg mx-auto">
                    Upload your document to start an intelligent conversation. Extract tables, clarify terms, and query data points in real time.
                  </p>
                </div>
                <UploadZone 
                  onUpload={handleUpload} 
                  maxFiles={1} 
                  title="Upload PDF to start chat"
                  description="Supports standard PDFs up to 50MB"
                />
              </div>
            </motion.div>
          )}

          {/* Phase 2: Split Workspace View */}
          {file && (
            <motion.div 
              key="workspace"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="absolute inset-0 flex"
            >
              {/* Left Pane - Document Reader View */}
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

              {/* Right Pane - Chat Feed */}
              <aside className="w-full md:w-[420px] lg:w-[460px] bg-card flex flex-col shrink-0 overflow-hidden border-l border-border">
                
                {/* Chat Header */}
                <div className="p-4 border-b border-border bg-secondary/20 flex items-center gap-3 shrink-0">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <Brain className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">RaiPDF Document AI</h3>
                    <p className="text-[10px] text-muted-foreground">Gemini flash model workspace</p>
                  </div>
                </div>

                {/* Messages Container */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {messages.map((msg, idx) => (
                    <div 
                      key={idx}
                      className={`flex gap-3 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                    >
                      {msg.sender === "ai" && (
                        <div className="w-7 h-7 rounded-full bg-secondary border border-border flex items-center justify-center shrink-0">
                          <Bot className="w-3.5 h-3.5 text-primary" />
                        </div>
                      )}
                      <div className={`p-3 px-4 rounded-[16px] text-xs max-w-[85%] leading-relaxed ${
                        msg.sender === "user" 
                          ? "bg-primary text-primary-foreground rounded-tr-none font-medium shadow-sm"
                          : "bg-secondary text-foreground rounded-tl-none border border-border"
                      }`}>
                        {msg.text.split("\n").map((line, lIdx) => (
                          <p key={lIdx} className={lIdx > 0 ? "mt-1.5" : ""}>
                            {line}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}

                  {isThinking && (
                    <div className="flex gap-3 justify-start">
                      <div className="w-7 h-7 rounded-full bg-secondary border border-border flex items-center justify-center shrink-0">
                        <Bot className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <div className="p-3 bg-secondary text-foreground rounded-[16px] rounded-tl-none border border-border flex items-center gap-2">
                        <div className="flex gap-1 items-center">
                          <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                          <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                          <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                        </div>
                        <span className="text-[10px] text-muted-foreground font-mono">Thinking...</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Suggestions Section */}
                <div className="p-4 bg-secondary/20 border-t border-border space-y-2 shrink-0">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase font-mono tracking-wider px-1">Suggested Questions</p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.map((sug, sIdx) => (
                      <button 
                        key={sIdx}
                        onClick={() => askAi(sug)}
                        disabled={isThinking}
                        className="text-left text-[11px] bg-card hover:bg-secondary border border-border hover:border-primary/30 py-1.5 px-3 rounded-full text-foreground font-medium transition-colors truncate max-w-full"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Input Area */}
                <form onSubmit={handleSend} className="p-4 border-t border-border flex gap-2 bg-card shrink-0">
                  <input 
                    type="text"
                    placeholder="Ask a question about this PDF..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={isThinking || isParsing}
                    className="flex-1 bg-secondary border border-input rounded-xl px-4 py-2.5 text-xs focus:border-primary outline-none focus:ring-2 focus:ring-primary/25 transition-all text-foreground"
                  />
                  <AppButton type="submit" size="icon" disabled={isThinking || isParsing || !input.trim()}>
                    <Send className="w-4 h-4" />
                  </AppButton>
                </form>

              </aside>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

    </div>
  );
}
