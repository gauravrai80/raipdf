import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Extract PDF Pages - Save Specific Pages as New PDF | RaiPDF",
  description: "Select and extract specific pages from a PDF document to save them as a separate, new PDF file. Fast, simple, and secure.",
  keywords: ["extract PDF pages","save pages from PDF","select PDF pages","separate PDF page online"],
  openGraph: {
    title: "Extract PDF Pages - Save Specific Pages as New PDF | RaiPDF",
    description: "Select and extract specific pages from a PDF document to save them as a separate, new PDF file. Fast, simple, and secure.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/extract-pages",
  }
};

export default function ExtractPagesLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Extract PDF Pages",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Select and extract specific pages from a PDF document to save them as a separate, new PDF file. Fast, simple, and secure.",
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
