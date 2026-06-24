import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ToolCard } from "@/components/tool-card";
import { 
  Combine, Scissors, Minimize, FileText, Type, FileImage, FileLock2, LockOpen,
  FileMinus, FileOutput, Layers, RotateCw, Wrench, Presentation, Table, ImagePlus,
  Baseline, PenTool, PenLine, Droplet, Hash, Scan, Sparkles, MessageSquare, Languages
} from "lucide-react";

export default function ToolsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-6xl mx-auto space-y-12 animate-fade-in p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">All Tools</h1>
        <p className="text-muted-foreground mt-2">
          Explore our complete collection of PDF tools categorized for your convenience.
        </p>
      </div>

      {/* Popular Section */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-yellow-500" />
          Popular Tools
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <ToolCard title="Merge PDF" description="Combine multiple PDF files or pages into one seamless document." icon={<Combine className="h-7 w-7" />} href="/tools/merge" color="blue" isPopular />
          <ToolCard title="Split PDF" description="Separate one page or a whole set for easy conversion." icon={<Scissors className="h-7 w-7" />} href="/tools/split" color="purple" />
          <ToolCard title="Compress PDF" description="Reduce file size while optimizing for maximal PDF quality." icon={<Minimize className="h-7 w-7" />} href="/tools/compress" color="green" />
          <ToolCard title="PDF to Word" description="Convert your PDFs to editable DOCX documents." icon={<FileText className="h-7 w-7" />} href="/tools/pdf-to-word" color="orange" />
          <ToolCard title="Edit PDF" description="Add text, images, shapes or freehand annotations." icon={<Type className="h-7 w-7" />} href="/tools/edit" color="yellow" />
          <ToolCard title="PDF to Images" description="Convert each PDF page into a JPG or extract all images." icon={<FileImage className="h-7 w-7" />} href="/tools/pdf-to-jpg" color="red" />
          <ToolCard title="Protect PDF" description="Encrypt your PDF with a password to prevent unauthorized access." icon={<FileLock2 className="h-7 w-7" />} href="/tools/protect" color="blue" />
          <ToolCard title="Unlock PDF" description="Remove PDF password security." icon={<LockOpen className="h-7 w-7" />} href="/tools/unlock" color="purple" />
        </div>
      </div>

      <hr className="border-border/50" />

      {/* PDF Organization */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <Layers className="w-6 h-6 text-sky-500" />
          PDF Organization
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <ToolCard title="Merge PDF" description="Combine multiple PDFs." icon={<Combine className="h-7 w-7" />} href="/tools/merge" color="blue" />
          <ToolCard title="Split PDF" description="Extract or separate pages." icon={<Scissors className="h-7 w-7" />} href="/tools/split" color="purple" />
          <ToolCard title="Remove Pages" description="Delete pages from a PDF." icon={<FileMinus className="h-7 w-7" />} href="/tools/remove-pages" color="red" />
          <ToolCard title="Extract Pages" description="Get specific pages from a PDF." icon={<FileOutput className="h-7 w-7" />} href="/tools/extract-pages" color="green" />
          <ToolCard title="Organize PDF" description="Sort, add, or delete pages." icon={<Layers className="h-7 w-7" />} href="/tools/organize" color="blue" />
          <ToolCard title="Rotate PDF" description="Rotate pages in your PDF." icon={<RotateCw className="h-7 w-7" />} href="/tools/rotate" color="orange" />
        </div>
      </div>

      <hr className="border-border/50" />

      {/* PDF Optimization */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <Minimize className="w-6 h-6 text-emerald-500" />
          PDF Optimization
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <ToolCard title="Compress PDF" description="Reduce file size." icon={<Minimize className="h-7 w-7" />} href="/tools/compress" color="green" />
          <ToolCard title="Repair PDF" description="Fix a corrupted or broken PDF." icon={<Wrench className="h-7 w-7" />} href="/tools/repair" color="yellow" />
        </div>
      </div>

      <hr className="border-border/50" />

      {/* PDF Conversion */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <RotateCw className="w-6 h-6 text-orange-500" />
          PDF Conversion
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <ToolCard title="PDF to Word" description="PDF to editable DOCX." icon={<FileText className="h-7 w-7" />} href="/tools/pdf-to-word" color="blue" />
          <ToolCard title="PDF to PowerPoint" description="PDF to PPTX presentations." icon={<Presentation className="h-7 w-7" />} href="/tools/pdf-to-ppt" color="orange" />
          <ToolCard title="PDF to Excel" description="PDF to XLSX spreadsheets." icon={<Table className="h-7 w-7" />} href="/tools/pdf-to-excel" color="green" />
          <ToolCard title="Word to PDF" description="DOCX documents to PDF." icon={<FileText className="h-7 w-7" />} href="/tools/word-to-pdf" color="blue" />
          <ToolCard title="PPT to PDF" description="PowerPoint to PDF format." icon={<Presentation className="h-7 w-7" />} href="/tools/ppt-to-pdf" color="orange" />
          <ToolCard title="Excel to PDF" description="Spreadsheets to PDF documents." icon={<Table className="h-7 w-7" />} href="/tools/excel-to-pdf" color="green" />
          <ToolCard title="Images to PDF" description="JPG/PNG images to PDF." icon={<ImagePlus className="h-7 w-7" />} href="/tools/images-to-pdf" color="purple" />
          <ToolCard title="PDF to Images" description="PDF pages to JPG/PNG." icon={<FileImage className="h-7 w-7" />} href="/tools/pdf-to-jpg" color="red" />
        </div>
      </div>

      <hr className="border-border/50" />

      {/* Editing */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <Type className="w-6 h-6 text-yellow-500" />
          Editing
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <ToolCard title="Edit PDF" description="Add text, images, and shapes." icon={<Type className="h-7 w-7" />} href="/tools/edit" color="yellow" />
          <ToolCard title="Add Text" description="Insert text into a PDF." icon={<Baseline className="h-7 w-7" />} href="/tools/add-text" color="blue" />
          <ToolCard title="Add Images" description="Insert images into a PDF." icon={<ImagePlus className="h-7 w-7" />} href="/tools/add-images" color="green" />
          <ToolCard title="Annotate PDF" description="Draw and highlight on PDF." icon={<PenTool className="h-7 w-7" />} href="/tools/annotate" color="orange" />
          <ToolCard title="Sign PDF" description="Add digital signatures." icon={<PenLine className="h-7 w-7" />} href="/tools/sign" color="purple" />
          <ToolCard title="Add Watermark" description="Stamp your PDFs." icon={<Droplet className="h-7 w-7" />} href="/tools/watermark" color="blue" />
          <ToolCard title="Add Page Numbers" description="Number pages automatically." icon={<Hash className="h-7 w-7" />} href="/tools/page-numbers" color="purple" />
        </div>
      </div>

      <hr className="border-border/50" />

      {/* Security */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <FileLock2 className="w-6 h-6 text-blue-500" />
          Security
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <ToolCard title="Protect PDF" description="Add password encryption." icon={<FileLock2 className="h-7 w-7" />} href="/tools/protect" color="blue" />
          <ToolCard title="Unlock PDF" description="Remove password protection." icon={<LockOpen className="h-7 w-7" />} href="/tools/unlock" color="purple" />
        </div>
      </div>

      <hr className="border-border/50" />

      {/* AI Features */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-violet-500" />
          AI Features
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <ToolCard title="OCR Scanner" description="Extract text from scanned PDFs." icon={<Scan className="h-7 w-7" />} href="/tools/ocr" color="blue" />
          <ToolCard title="Summarize PDF" description="Get AI-powered summaries." icon={<Sparkles className="h-7 w-7" />} href="/tools/summarize" color="purple" />
          <ToolCard title="Chat with PDF" description="Ask questions to your document." icon={<MessageSquare className="h-7 w-7" />} href="/tools/chat" color="green" />
          <ToolCard title="Translate PDF" description="Translate document language." icon={<Languages className="h-7 w-7" />} href="/tools/translate" color="blue" />
        </div>
      </div>
      </main>
      <Footer />
    </div>
  );
}
