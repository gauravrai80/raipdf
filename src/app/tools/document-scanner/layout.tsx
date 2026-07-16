import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free AI Document Scanner - Scan & Convert to PDF | RaiPDF",
  description: "Scan invoices, receipts, and paper files from your mobile or PC, auto-detect borders, and automatically enhance legibility to export clean PDFs.",
  keywords: ["online document scanner","free mobile scanner","crop page online","scan paper to PDF","auto crop scanner","document scan online"],
  openGraph: {
    title: "Free AI Document Scanner - Scan & Convert to PDF | RaiPDF",
    description: "Scan invoices, receipts, and paper files from your mobile or PC, auto-detect borders, and automatically enhance legibility to export clean PDFs.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/document-scanner",
  }
};

export default function DocumentScannerLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Free AI Document Scanner",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Scan invoices, receipts, and paper files from your mobile or PC, auto-detect borders, and automatically enhance legibility to export clean PDFs.",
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
