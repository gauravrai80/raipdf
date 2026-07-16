import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF to Excel - Convert PDF Tables to Spreadsheet | RaiPDF",
  description: "Extract tables and structured data from PDF files into editable Microsoft Excel files (.xlsx). High accuracy formatting and table detection.",
  keywords: ["PDF to Excel","convert PDF to XLSX","extract table from PDF","PDF to spreadsheet"],
  openGraph: {
    title: "PDF to Excel - Convert PDF Tables to Spreadsheet | RaiPDF",
    description: "Extract tables and structured data from PDF files into editable Microsoft Excel files (.xlsx). High accuracy formatting and table detection.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/pdf-to-excel",
  }
};

export default function PdfToExcelLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "PDF to Excel",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Extract tables and structured data from PDF files into editable Microsoft Excel files (.xlsx). High accuracy formatting and table detection.",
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
