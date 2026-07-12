"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { ToolCard } from "@/components/ui/ToolCard";
import { AppButton } from "@/components/ui/AppButton";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Combine, Scissors, Minimize, FileText, Type, FileImage, FileLock2, LockOpen,
  FileMinus, FileOutput, Layers, RotateCw, Wrench, Presentation, Table, ImagePlus,
  Baseline, PenTool, PenLine, Droplet, Hash, Scan, Sparkles, MessageSquare, Languages,
  FolderArchive, Search
} from "lucide-react";

interface ToolItem {
  title: string;
  description: string;
  icon: React.ReactNode;
  href: string;
  color: "blue" | "purple" | "green" | "orange" | "red" | "yellow";
  category: "organize" | "optimize" | "convert" | "edit" | "security" | "ai";
  isPopular?: boolean;
  isComingSoon?: boolean;
}

const CATEGORIES = [
  { id: "all", label: "All Tools" },
  { id: "organize", label: "Organize" },
  { id: "optimize", label: "Optimize" },
  { id: "convert", label: "Convert" },
  { id: "edit", label: "Edit" },
  { id: "security", label: "Security" },
  { id: "ai", label: "AI Features" },
];

const ALL_TOOLS: ToolItem[] = [
  // Organize
  { title: "Merge PDF", description: "Combine multiple PDF files or pages into one seamless document.", icon: <Combine className="h-6 w-6" />, href: "/tools/merge", color: "blue", category: "organize", isPopular: true },
  { title: "Split PDF", description: "Separate one page or a whole set for easy conversion into independent files.", icon: <Scissors className="h-6 w-6" />, href: "/tools/split", color: "purple", category: "organize" },
  { title: "Remove Pages", description: "Delete specific pages from a PDF document to trim file size.", icon: <FileMinus className="h-6 w-6" />, href: "/tools/remove-pages", color: "red", category: "organize" },
  { title: "Extract Pages", description: "Get specific pages from a PDF and save them as a separate file.", icon: <FileOutput className="h-6 w-6" />, href: "/tools/extract-pages", color: "green", category: "organize" },
  { title: "Organize PDF", description: "Reorder, rotate, or delete pages in your PDF workspace.", icon: <Layers className="h-6 w-6" />, href: "/tools/organize", color: "blue", category: "organize" },
  { title: "Rotate PDF", description: "Rotate one or multiple pages within a PDF file.", icon: <RotateCw className="h-6 w-6" />, href: "/tools/rotate", color: "orange", category: "organize" },

  // Optimize
  { title: "Compress PDF", description: "Reduce file size while optimizing for maximal PDF visual quality.", icon: <Minimize className="h-6 w-6" />, href: "/tools/compress", color: "green", category: "optimize", isPopular: true },
  { title: "Zip Creator", description: "Compress files and folders into a ZIP archive, preserving directory structure.", icon: <FolderArchive className="h-6 w-6" />, href: "/tools/zip-creator", color: "purple", category: "optimize" },
  { title: "Repair PDF", description: "Fix and rebuild corrupted, damaged, or unreadable PDF files.", icon: <Wrench className="h-6 w-6" />, href: "/tools/repair", color: "yellow", category: "optimize" },

  // Convert
  { title: "PDF to Word", description: "Convert your PDFs to editable Microsoft Word files.", icon: <FileText className="h-6 w-6" />, href: "/tools/pdf-to-word", color: "blue", category: "convert", isPopular: true },
  { title: "Word to PDF", description: "Convert DOC and DOCX documents into clean PDF format.", icon: <FileText className="h-6 w-6" />, href: "/tools/word-to-pdf", color: "blue", category: "convert" },
  { title: "PPT to PDF", description: "Convert PowerPoint slide presentations into PDFs.", icon: <Presentation className="h-6 w-6" />, href: "/tools/ppt-to-pdf", color: "orange", category: "convert" },
  { title: "Excel to PDF", description: "Convert Excel spreadsheets to PDF format.", icon: <Table className="h-6 w-6" />, href: "/tools/excel-to-pdf", color: "green", category: "convert" },
  { title: "Images to PDF", description: "Convert JPG, PNG, BMP, and GIF images to PDF document formats.", icon: <ImagePlus className="h-6 w-6" />, href: "/tools/images-to-pdf", color: "purple", category: "convert" },
  { title: "PDF to Images", description: "Extract pages of a PDF as high-resolution PNG or JPG images.", icon: <FileImage className="h-6 w-6" />, href: "/tools/pdf-to-jpg", color: "red", category: "convert" },

  // Edit
  { title: "Document Scanner", description: "Scan documents, enhance image quality, detect edges automatically and convert to PDF.", icon: <Scan className="h-6 w-6" />, href: "/tools/document-scanner", color: "red", category: "edit", isPopular: true },
  { title: "Edit PDF", description: "Add custom text, images, shapes or freehand annotations.", icon: <Type className="h-6 w-6" />, href: "/tools/edit", color: "yellow", category: "edit" },
  { title: "Add Text", description: "Insert text annotations and comments into a PDF.", icon: <Baseline className="h-6 w-6" />, href: "/tools/add-text", color: "blue", category: "edit" },
  { title: "Add Images", description: "Upload and place images inside your document page.", icon: <ImagePlus className="h-6 w-6" />, href: "/tools/add-images", color: "green", category: "edit" },
  { title: "Annotate PDF", description: "Highlight text, underline items, and strikeout pages.", icon: <PenTool className="h-6 w-6" />, href: "/tools/annotate", color: "orange", category: "edit" },
  { title: "Sign PDF", description: "Draw, type, or upload an image of your signature to sign off.", icon: <PenLine className="h-6 w-6" />, href: "/tools/sign", color: "purple", category: "edit" },
  { title: "Add Watermark", description: "Stamp custom images or text over PDF pages in seconds.", icon: <Droplet className="h-6 w-6" />, href: "/tools/watermark", color: "blue", category: "edit" },
  { title: "Add Page Numbers", description: "Number PDF pages automatically at header or footer.", icon: <Hash className="h-6 w-6" />, href: "/tools/page-numbers", color: "purple", category: "edit" },

  // Security
  { title: "Protect PDF", description: "Encrypt your PDF with a strong password to prevent access.", icon: <FileLock2 className="h-6 w-6" />, href: "/tools/protect", color: "blue", category: "security" },
  { title: "Unlock PDF", description: "Decrypt and remove password security from protected PDFs.", icon: <LockOpen className="h-6 w-6" />, href: "/tools/unlock", color: "purple", category: "security" },

  // AI Features
  { title: "AI PDF Enhancer", description: "Automatically enhance blurry, faded, scanned, old, or low-resolution PDFs in one click.", icon: <Sparkles className="h-6 w-6" />, href: "/tools/enhance", color: "purple", category: "ai", isPopular: true },
  { title: "OCR Scanner", description: "Extract selectable text from scanned PDF layouts using AI OCR.", icon: <Scan className="h-6 w-6" />, href: "/tools/ocr", color: "blue", category: "ai" },
  { title: "Summarize PDF", description: "Generate concise, structured AI summaries of long documents.", icon: <Sparkles className="h-6 w-6" />, href: "/tools/summarize", color: "purple", category: "ai", isComingSoon: true },
  { title: "Chat with PDF", description: "Ask questions, extract data points, and chat with your document.", icon: <MessageSquare className="h-6 w-6" />, href: "/tools/chat", color: "green", category: "ai", isComingSoon: true },
  { title: "Translate PDF", description: "Translate your PDF files into 50+ languages with neural AI.", icon: <Languages className="h-6 w-6" />, href: "/tools/translate", color: "blue", category: "ai" },
];

function ToolsPageContent() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const searchParams = useSearchParams();

  useEffect(() => {
    const query = searchParams.get("search");
    if (query) {
      setSearchQuery(query);
    }
  }, [searchParams]);

  const filteredTools = ALL_TOOLS.filter(
    (tool) =>
      (activeCategory === "all" || tool.category === activeCategory) &&
      (tool.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="w-full max-w-7xl mx-auto space-y-10 animate-fade-in p-6 sm:p-8 lg:p-12">
      <PageHeader 
        title="All Tools" 
        description="Explore our complete collection of document tools, engineered for high-precision workflows."
      />

      {/* Tool Search & Category Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center border-b border-border pb-4 w-full overflow-hidden min-w-0">
        <div className="flex items-center gap-2 overflow-x-auto w-full max-w-full scrollbar-none min-w-0">
          {CATEGORIES.map((category) => (
            <AppButton
              key={category.id}
              variant={activeCategory === category.id ? "primary" : "secondary"}
              size="sm"
              onClick={() => setActiveCategory(category.id)}
              className="shrink-0"
            >
              {category.label}
            </AppButton>
          ))}
        </div>

        <div className="w-full md:w-80 relative flex items-center">
          <Search className="absolute left-3 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Search for tools..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-sm font-semibold"
          />
        </div>
      </div>

      {/* Grid Display */}
      <motion.div 
        layout
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
      >
        <AnimatePresence mode="popLayout">
          {filteredTools.map((tool) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              key={tool.title}
              className="h-full"
            >
              <ToolCard 
                title={tool.title}
                description={tool.description}
                icon={tool.icon}
                href={tool.href}
                color={tool.color}
                isPopular={tool.isPopular}
                isAi={tool.category === "ai"}
                isComingSoon={tool.isComingSoon}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export default function ToolsPage() {
  return (
    <Suspense fallback={
      <div className="w-full max-w-7xl mx-auto p-12 text-center text-muted-foreground">
        Loading tools...
      </div>
    }>
      <ToolsPageContent />
    </Suspense>
  );
}
