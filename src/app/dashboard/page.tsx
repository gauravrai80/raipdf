import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { ToolCard } from "@/components/tool-card";
import { 
  Combine, Scissors, Minimize, FileText, Type, FileImage, FileLock2, LockOpen,
  Image as ImageIcon, Trash2, Stamp, LayoutGrid, Replace, Settings, Edit3,
  MessageSquare, FileSpreadsheet, ScanText, Layers, Hash, Wrench, RefreshCw, PenTool, AlignLeft, Languages
} from "lucide-react";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  const tools = [
    // Active Tools
    { title: "Merge PDF", description: "Combine multiple PDF files or pages into one seamless document.", icon: <Combine className="h-7 w-7" />, href: "/tools/merge", color: "blue", active: true },
    { title: "Split PDF", description: "Separate one page or a whole set for easy conversion.", icon: <Scissors className="h-7 w-7" />, href: "/tools/split", color: "purple", active: true },
    { title: "Compress PDF", description: "Reduce file size while optimizing for maximal PDF quality.", icon: <Minimize className="h-7 w-7" />, href: "/tools/compress", color: "green", active: true },
    { title: "PDF to Word", description: "Convert your PDFs to editable DOCX documents.", icon: <FileText className="h-7 w-7" />, href: "/tools/pdf-to-word", color: "orange", active: true },
    { title: "Edit PDF", description: "Add text, images, shapes or freehand annotations.", icon: <Type className="h-7 w-7" />, href: "/tools/edit", color: "yellow", active: true },
    { title: "PDF to JPG", description: "Convert each PDF page into a JPG or extract all images.", icon: <FileImage className="h-7 w-7" />, href: "/tools/pdf-to-jpg", color: "red", active: true },
    { title: "Word to PDF", description: "Convert DOC and DOCX files into PDF.", icon: <FileText className="h-7 w-7" />, href: "/tools/word-to-pdf", color: "blue", active: true },
    { title: "PPT to PDF", description: "Convert Powerpoint presentations to PDF.", icon: <LayoutGrid className="h-7 w-7" />, href: "/tools/ppt-to-pdf", color: "orange", active: true },
    { title: "Images to PDF", description: "Convert JPG, PNG, and more to PDF.", icon: <ImageIcon className="h-7 w-7" />, href: "/tools/images-to-pdf", color: "green", active: true },
    { title: "Remove Pages", description: "Remove pages from your PDF file.", icon: <Trash2 className="h-7 w-7" />, href: "/tools/remove-pages", color: "red", active: true },
    { title: "Extract Pages", description: "Extract specific pages from your PDF.", icon: <Replace className="h-7 w-7" />, href: "/tools/extract-pages", color: "purple", active: true },
    { title: "Add Watermark", description: "Stamp an image or text over your PDF in seconds.", icon: <Stamp className="h-7 w-7" />, href: "/tools/watermark", color: "blue", active: true },
    { title: "Protect PDF", description: "Encrypt your PDF with a password.", icon: <FileLock2 className="h-7 w-7" />, href: "/tools/protect", color: "blue", active: true },
    { title: "Unlock PDF", description: "Remove PDF password security.", icon: <LockOpen className="h-7 w-7" />, href: "/tools/unlock", color: "purple", active: true },

    // Inactive Tools
    { title: "Add Images", description: "Insert images into your PDF.", icon: <ImageIcon className="h-7 w-7" />, href: "#", color: "green", active: false },
    { title: "Add Text", description: "Add text boxes to your PDF.", icon: <Type className="h-7 w-7" />, href: "#", color: "yellow", active: false },
    { title: "Annotate", description: "Highlight, underline, and strikeout text.", icon: <Edit3 className="h-7 w-7" />, href: "#", color: "blue", active: false },
    { title: "Chat with PDF", description: "Ask questions and chat with your document.", icon: <MessageSquare className="h-7 w-7" />, href: "#", color: "purple", active: false },
    { title: "Excel to PDF", description: "Convert spreadsheets to PDF.", icon: <FileSpreadsheet className="h-7 w-7" />, href: "#", color: "green", active: false },
    { title: "OCR PDF", description: "Make text in scanned PDFs searchable.", icon: <ScanText className="h-7 w-7" />, href: "#", color: "blue", active: false },
    { title: "Organize PDF", description: "Sort, add and delete PDF pages.", icon: <Layers className="h-7 w-7" />, href: "#", color: "orange", active: false },
    { title: "Page Numbers", description: "Add page numbers into PDFs.", icon: <Hash className="h-7 w-7" />, href: "#", color: "purple", active: false },
    { title: "PDF to Excel", description: "Convert PDF to XLSX.", icon: <FileSpreadsheet className="h-7 w-7" />, href: "#", color: "green", active: false },
    { title: "PDF to PPT", description: "Convert PDF to Powerpoint.", icon: <LayoutGrid className="h-7 w-7" />, href: "#", color: "red", active: false },
    { title: "Repair PDF", description: "Repair a damaged PDF.", icon: <Wrench className="h-7 w-7" />, href: "#", color: "blue", active: false },
    { title: "Rotate PDF", description: "Rotate your PDFs the way you need them.", icon: <RefreshCw className="h-7 w-7" />, href: "#", color: "purple", active: false },
    { title: "Sign PDF", description: "Create a signature and sign PDFs.", icon: <PenTool className="h-7 w-7" />, href: "#", color: "blue", active: false },
    { title: "Summarize PDF", description: "Get a summary of your document.", icon: <AlignLeft className="h-7 w-7" />, href: "#", color: "orange", active: false },
    { title: "Translate PDF", description: "Translate your PDF into other languages.", icon: <Languages className="h-7 w-7" />, href: "#", color: "green", active: false },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, {session?.user?.name || "User"}
        </h1>
        <p className="text-muted-foreground">
          Select a tool below to start processing your PDFs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {tools.map((tool, index) => (
          <ToolCard 
            key={index}
            title={tool.title} 
            description={tool.description}
            icon={tool.icon}
            href={tool.href}
            color={tool.color as "blue" | "purple" | "green" | "orange" | "red" | "yellow"}
            isComingSoon={!tool.active}
          />
        ))}
      </div>

      <div className="mt-12">
        <h2 className="text-2xl font-semibold mb-6">Recent Files</h2>
        <div className="glass-panel rounded-2xl p-8 text-center border-dashed border-2 border-muted-foreground/20">
          <p className="text-muted-foreground">No recent files found. Upload a file to get started.</p>
        </div>
      </div>
    </div>
  );
}
