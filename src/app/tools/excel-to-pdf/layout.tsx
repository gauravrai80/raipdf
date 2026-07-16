import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Excel to PDF - Convert Excel Spreadsheets to PDF | RaiPDF",
  description: "Convert Excel spreadsheets (.xlsx and .xls) to high-quality PDF documents online. Perfect page scaling, column fitting, and formatting preservation.",
  keywords: ["Excel to PDF","convert XLS to PDF","convert XLSX to PDF","convert spreadsheet to PDF"],
  openGraph: {
    title: "Excel to PDF - Convert Excel Spreadsheets to PDF | RaiPDF",
    description: "Convert Excel spreadsheets (.xlsx and .xls) to high-quality PDF documents online. Perfect page scaling, column fitting, and formatting preservation.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/excel-to-pdf",
  }
};

export default function ExcelToPdfLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Excel to PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Convert Excel spreadsheets (.xlsx and .xls) to high-quality PDF documents online. Perfect page scaling, column fitting, and formatting preservation.",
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
