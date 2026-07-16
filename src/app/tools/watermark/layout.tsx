import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Add Watermark to PDF - Stamp PDF Pages Online | RaiPDF",
  description: "Stamp custom images or text over PDF pages in seconds. Choose transparency, size, position, angle, and page ranges.",
  keywords: ["add watermark to PDF","watermark PDF online","stamp PDF","insert logo in PDF"],
  openGraph: {
    title: "Add Watermark to PDF - Stamp PDF Pages Online | RaiPDF",
    description: "Stamp custom images or text over PDF pages in seconds. Choose transparency, size, position, angle, and page ranges.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/watermark",
  }
};

export default function WatermarkLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Add Watermark to PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Stamp custom images or text over PDF pages in seconds. Choose transparency, size, position, angle, and page ranges.",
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
