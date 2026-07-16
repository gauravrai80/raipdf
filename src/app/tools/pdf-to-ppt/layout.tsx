import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF to PowerPoint - Convert PDF to Slides Online | RaiPDF",
  description: "Convert PDF documents to editable Microsoft PowerPoint (.pptx) slide presentations. Retains text formatting, layouts, and image quality.",
  keywords: ["PDF to PPT","PDF to PowerPoint","convert PDF to slides","convert PDF to PPTX"],
  openGraph: {
    title: "PDF to PowerPoint - Convert PDF to Slides Online | RaiPDF",
    description: "Convert PDF documents to editable Microsoft PowerPoint (.pptx) slide presentations. Retains text formatting, layouts, and image quality.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/pdf-to-ppt",
  }
};

export default function PdfToPptLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "PDF to PowerPoint",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Convert PDF documents to editable Microsoft PowerPoint (.pptx) slide presentations. Retains text formatting, layouts, and image quality.",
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
