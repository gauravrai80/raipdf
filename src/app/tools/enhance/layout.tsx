import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI PDF Enhancer - Clean Scans & Sharpen Text | RaiPDF",
  description: "Instantly clean up scanned pages, remove shadows, adjust contrast, and sharpen blurred text on PDF documents with our AI-powered document enhancer.",
  keywords: ["AI PDF Enhancer","enhance scan PDF","clean scanned PDF","remove shadows from PDF","sharpen PDF text","document cleanup"],
  openGraph: {
    title: "AI PDF Enhancer - Clean Scans & Sharpen Text | RaiPDF",
    description: "Instantly clean up scanned pages, remove shadows, adjust contrast, and sharpen blurred text on PDF documents with our AI-powered document enhancer.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/enhance",
  }
};

export default function EnhanceLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "AI PDF Enhancer",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Instantly clean up scanned pages, remove shadows, adjust contrast, and sharpen blurred text on PDF documents with our AI-powered document enhancer.",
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
