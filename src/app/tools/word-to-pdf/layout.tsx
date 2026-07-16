import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Word to PDF - Convert DOC/DOCX to PDF Online | RaiPDF",
  description: "Convert DOC and DOCX Microsoft Word documents into clean, professional PDF formats. High accuracy conversion with layout preservation.",
  keywords: ["Word to PDF","convert DOCX to PDF","convert DOC to PDF","Word to PDF converter"],
  openGraph: {
    title: "Word to PDF - Convert DOC/DOCX to PDF Online | RaiPDF",
    description: "Convert DOC and DOCX Microsoft Word documents into clean, professional PDF formats. High accuracy conversion with layout preservation.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/word-to-pdf",
  }
};

export default function WordToPdfLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Word to PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Convert DOC and DOCX Microsoft Word documents into clean, professional PDF formats. High accuracy conversion with layout preservation.",
    "browserRequirements": "Requires HTML5 compatible browser.",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
