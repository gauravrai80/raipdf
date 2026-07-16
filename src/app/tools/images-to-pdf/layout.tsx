import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Images to PDF - Convert JPG, PNG to PDF Online | RaiPDF",
  description: "Convert JPG, PNG, BMP, and GIF images to high-quality PDF files instantly. Reorder images, set custom margins, and combine them into one document.",
  keywords: ["Images to PDF","convert JPG to PDF","convert PNG to PDF","combine images to PDF","photos to PDF"],
  openGraph: {
    title: "Images to PDF - Convert JPG, PNG to PDF Online | RaiPDF",
    description: "Convert JPG, PNG, BMP, and GIF images to high-quality PDF files instantly. Reorder images, set custom margins, and combine them into one document.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/images-to-pdf",
  }
};

export default function ImagesToPdfLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Images to PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Convert JPG, PNG, BMP, and GIF images to high-quality PDF files instantly. Reorder images, set custom margins, and combine them into one document.",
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
