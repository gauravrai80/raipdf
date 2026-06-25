"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { AppButton } from "@/components/ui/AppButton";
import { 
  Sparkles, Send, Brain, Bot, User, ArrowLeft,
  ChevronLeft, ChevronRight, FileText, Download, FilePlus
} from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

interface ChatMessage {
  sender: "user" | "ai";
  text: string;
  isThinking?: boolean;
}

export default function AiChatPage() {
  const [file, setFile] = useState<File | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { sender: "ai", text: "Hello! I am your RaiPDF AI Assistant. Upload your document and ask me anything about its content, formulas, or key figures." }
  ]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setMessages([
        { sender: "ai", text: `I have successfully analyzed "${files[0].name}". What would you like to know about it?` }
      ]);
    }
  };

  const askAi = (query: string) => {
    if (!query.trim()) return;

    setMessages((prev) => [...prev, { sender: "user", text: query }]);
    setInput("");
    setIsThinking(true);

    // Mock thinking state
    setTimeout(() => {
      let responseText = "Based on my analysis of the document, here are the key highlights:\n\n1. **Core Growth:** The revenue metrics demonstrate a solid 15% increase year-over-year.\n2. **Operations:** Profit margins improved from cost optimizations.\n3. **Forward Outlook:** Q4 shows strong momentum driven by new integrations.";
      
      if (query.toLowerCase().includes("summarize") || query.toLowerCase().includes("summary")) {
        responseText = "This document presents the Q3 2024 performance overview. It details positive financial trajectories, including a 15% YoY growth in revenue, driven primarily by enterprise software adoption (up 22%). The outlook remains stable with key operational expansions scheduled for Q4.";
      } else if (query.toLowerCase().includes("flag") || query.toLowerCase().includes("risk")) {
        responseText = "I did not detect any major risk factors or compliance warnings in this report. The balance sheet reflects standard operational procedures.";
      }

      setMessages((prev) => [
        ...prev,
        { sender: "ai", text: responseText }
      ]);
      setIsThinking(false);
    }, 1500);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    askAi(input);
  };

  const reset = () => {
    setFile(null);
    setMessages([
      { sender: "ai", text: "Hello! I am your RaiPDF AI Assistant. Upload your document and ask me anything about its content." }
    ]);
  };

  const suggestions = [
    "Summarize this document",
    "What are the key financial highlights?",
    "Are there any compliance risks?"
  ];

  return (
    <div className="h-screen w-screen flex flex-col bg-background overflow-hidden relative -mt-16 font-sans">
      {/* Header */}
      <header className="bg-card border-b border-border h-16 flex items-center justify-between px-6 shrink-0 z-50">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" className="rounded-full hover:bg-secondary">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </Button>
          </Link>
          <div className="h-5 w-px bg-border"></div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-500 fill-current" />
              <span>AI Chat Assistant</span>
            </span>
            <span className="text-[11px] text-muted-foreground font-mono">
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

      {!file ? (
        <div className="flex-grow flex items-center justify-center p-8 bg-secondary/30">
          <div className="w-full max-w-2xl text-center space-y-6">
            <h2 className="text-2xl font-bold text-foreground">Upload document to start AI Chat</h2>
            <UploadZone 
              onUpload={handleUpload} 
              maxFiles={1} 
              title="Upload PDF to chat with AI"
              description="Upload documents to extract data, translate, or summarize."
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden">
          
          {/* Left Pane - PDF Document Viewer */}
          <main className="flex-1 bg-secondary/40 flex flex-col items-center justify-center p-8 relative overflow-y-auto">
            <div className="bg-white dark:bg-zinc-950 w-full max-w-2xl min-h-[840px] rounded-lg border border-border shadow-md p-16 text-left select-none relative">
              <div className="flex justify-between items-start mb-12 border-b border-border pb-6">
                <div>
                  <h2 className="text-2xl font-extrabold text-foreground">{file.name}</h2>
                  <p className="text-xs text-muted-foreground mt-1 font-mono">Parsed Layout View</p>
                </div>
                <div className="p-2 bg-secondary border border-border rounded-xl">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
              </div>

              <div className="space-y-6 text-sm text-foreground leading-relaxed">
                <p className="font-semibold text-base text-primary">Executive Summary</p>
                <p>
                  This audited financial overview details the consolidated statement of performance. The revenues for Q3 2024 have demonstrated strong resilency against macro indicators, showing a 15% increase year-on-year.
                </p>
                <p>
                  Cost controls across enterprise operations accounted for an 8% drop in overall capital expense, leading to stronger free cash yields. Management expects to carry this momentum into Q4.
                </p>

                <div className="border border-border p-4 bg-secondary/50 rounded-xl space-y-2 mt-8">
                  <p className="font-bold text-xs text-foreground uppercase tracking-wider font-mono">Balance Sheet Snapshot</p>
                  <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                    <div className="flex justify-between border-b border-border/50 pb-1">
                      <span className="text-muted-foreground">Operating Revenue</span>
                      <span className="font-bold">$42.4M</span>
                    </div>
                    <div className="flex justify-between border-b border-border/50 pb-1">
                      <span className="text-muted-foreground">Net Income Margin</span>
                      <span className="font-bold">24.2%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Cash & Equivalents</span>
                      <span className="font-bold">$18.9M</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">R&D Investments</span>
                      <span className="font-bold">$6.1M</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Pagination Controls */}
            <div className="absolute bottom-6 bg-card/95 backdrop-blur border border-border px-4 py-2 rounded-full shadow-lg flex items-center gap-4 text-xs">
              <button className="text-muted-foreground hover:text-foreground">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="font-mono font-bold text-foreground">Page 1 of 6</span>
              <button className="text-muted-foreground hover:text-foreground">
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </main>

          {/* Right Pane - AI Chat panel */}
          <aside className="w-[420px] border-l border-border bg-card flex flex-col shrink-0 z-30">
            {/* Header */}
            <div className="p-4 border-b border-border bg-secondary/30 flex items-center gap-2.5">
              <div className="p-2 bg-primary/10 border border-primary/10 rounded-lg text-primary">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">RaiPDF Document AI</h3>
                <p className="text-[11px] text-muted-foreground">Powered by Gemini models</p>
              </div>
            </div>

            {/* Chat Thread */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((msg, idx) => (
                <div 
                  key={idx}
                  className={`flex gap-3 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.sender === "ai" && (
                    <div className="w-8 h-8 rounded-full bg-secondary border border-border flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                  )}
                  <div className={`p-3.5 rounded-[16px] text-sm max-w-[80%] leading-relaxed ${
                    msg.sender === "user" 
                      ? "bg-primary text-primary-foreground rounded-tr-none font-medium shadow-sm"
                      : "bg-secondary text-foreground rounded-tl-none border border-border"
                  }`}>
                    {msg.text.split("\n").map((line, lIdx) => (
                      <p key={lIdx} className={lIdx > 0 ? "mt-2" : ""}>
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              ))}

              {isThinking && (
                <div className="flex gap-3 justify-start">
                  <div className="w-8 h-8 rounded-full bg-secondary border border-border flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-primary" />
                  </div>
                  <div className="p-3.5 bg-secondary text-foreground rounded-[16px] rounded-tl-none border border-border flex items-center gap-2.5">
                    <div className="flex gap-1.5 items-center">
                      <span className="h-2 w-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="h-2 w-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="h-2 w-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                    <span className="text-xs text-muted-foreground font-mono">Thinking...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Suggestion Cards */}
            <div className="p-4 bg-secondary/30 border-t border-border space-y-2">
              <p className="text-[10px] font-bold text-muted-foreground uppercase font-mono tracking-wide px-1">Suggested questions</p>
              <div className="flex flex-col gap-1.5">
                {suggestions.map((sug, sIdx) => (
                  <button 
                    key={sIdx}
                    onClick={() => askAi(sug)}
                    className="text-left text-xs bg-card hover:bg-secondary border border-border hover:border-primary/30 p-2.5 rounded-lg text-foreground font-medium transition-colors truncate"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Form */}
            <form onSubmit={handleSend} className="p-4 border-t border-border flex gap-2 bg-card shrink-0">
              <input 
                type="text"
                placeholder="Ask a question about this PDF..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isThinking}
                className="flex-1 bg-secondary border border-input rounded-xl px-4 py-2.5 text-sm focus:border-primary outline-none focus:ring-2 focus:ring-primary/25 transition-all text-foreground"
              />
              <AppButton type="submit" size="icon" disabled={isThinking || !input.trim()}>
                <Send className="w-4.5 h-4.5" />
              </AppButton>
            </form>
          </aside>

        </div>
      )}
    </div>
  );
}
