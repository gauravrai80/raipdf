import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF to Word - Convert PDF to Editable DOCX | RaiPDF",
  description: "Convert your PDF files into editable Microsoft Word (.docx) documents with high accuracy. Text, styles, and layouts are preserved.",
  keywords: ["PDF to Word","convert PDF to DOCX","make PDF editable","convert PDF to Word online"],
  openGraph: {
    title: "PDF to Word - Convert PDF to Editable DOCX | RaiPDF",
    description: "Convert your PDF files into editable Microsoft Word (.docx) documents with high accuracy. Text, styles, and layouts are preserved.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/pdf-to-word",
  }
};

export default function PdfToWordLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "PDF to Word",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Convert your PDF files into editable Microsoft Word (.docx) documents with high accuracy. Text, styles, and layouts are preserved.",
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
