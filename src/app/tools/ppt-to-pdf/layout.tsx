import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PowerPoint to PDF - Convert PPT/PPTX to PDF | RaiPDF",
  description: "Convert PowerPoint slide presentations (.ppt and .pptx) into clean PDF formats. Preserves animations, layouts, fonts, and graphics accurately.",
  keywords: ["PPT to PDF","convert PowerPoint to PDF","convert PPTX to PDF","slides to PDF"],
  openGraph: {
    title: "PowerPoint to PDF - Convert PPT/PPTX to PDF | RaiPDF",
    description: "Convert PowerPoint slide presentations (.ppt and .pptx) into clean PDF formats. Preserves animations, layouts, fonts, and graphics accurately.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/ppt-to-pdf",
  }
};

export default function PptToPdfLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "PowerPoint to PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Convert PowerPoint slide presentations (.ppt and .pptx) into clean PDF formats. Preserves animations, layouts, fonts, and graphics accurately.",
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
