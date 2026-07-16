import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI OCR Scanner - Convert Scanned PDF to Selectable Text | RaiPDF",
  description: "Extract selectable text from scanned PDF layouts and images using AI OCR. Convert unsearchable PDFs into search-optimized searchable documents.",
  keywords: ["AI OCR Scanner","extract text from PDF","scanned PDF to text","OCR PDF online","make PDF searchable"],
  openGraph: {
    title: "AI OCR Scanner - Convert Scanned PDF to Selectable Text | RaiPDF",
    description: "Extract selectable text from scanned PDF layouts and images using AI OCR. Convert unsearchable PDFs into search-optimized searchable documents.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/ocr",
  }
};

export default function OcrLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "AI OCR Scanner",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Extract selectable text from scanned PDF layouts and images using AI OCR. Convert unsearchable PDFs into search-optimized searchable documents.",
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
