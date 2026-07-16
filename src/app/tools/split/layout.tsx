import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Split PDF - Extract Pages or Split PDF Files | RaiPDF",
  description: "Split PDF documents by page range, separate individual pages, or extract multiple sheets into separate, independent PDF files.",
  keywords: ["Split PDF","extract pages from PDF","divide PDF file","separate PDF pages online"],
  openGraph: {
    title: "Split PDF - Extract Pages or Split PDF Files | RaiPDF",
    description: "Split PDF documents by page range, separate individual pages, or extract multiple sheets into separate, independent PDF files.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/split",
  }
};

export default function SplitLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Split PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Split PDF documents by page range, separate individual pages, or extract multiple sheets into separate, independent PDF files.",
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
