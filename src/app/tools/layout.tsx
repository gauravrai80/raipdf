import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";

export const metadata: Metadata = {
  title: "All PDF Tools - Merge, Convert, Edit & Compress | RaiPDF",
  description: "Access 30+ free online PDF tools. Merge, convert, compress, edit, sign, scan, protect, and search PDF files instantly.",
  keywords: ["PDF tools", "online PDF editor", "merge pdf", "compress pdf", "convert pdf"],
  openGraph: {
    title: "All PDF Tools - Merge, Convert, Edit & Compress | RaiPDF",
    description: "Access 30+ free online PDF tools. Merge, convert, compress, edit, sign, scan, protect, and search PDF files instantly.",
    type: "website",
  },
  alternates: {
    canonical: "/tools",
  }
};

export default function ToolsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 pt-16 w-full max-w-full overflow-x-hidden">{children}</main>
      <Footer />
    </div>
  );
}
