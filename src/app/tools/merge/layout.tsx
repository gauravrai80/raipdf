import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Merge PDF - Combine PDF Files Online for Free | RaiPDF",
  description: "Merge multiple PDF files and images into a single document in seconds. Easy drag-and-drop, secure, and preserves formatting.",
  keywords: ["Merge PDF","combine PDF online","join PDF files","free PDF merger"],
  openGraph: {
    title: "Merge PDF - Combine PDF Files Online for Free | RaiPDF",
    description: "Merge multiple PDF files and images into a single document in seconds. Easy drag-and-drop, secure, and preserves formatting.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/merge",
  }
};

export default function MergeLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Merge PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Merge multiple PDF files and images into a single document in seconds. Easy drag-and-drop, secure, and preserves formatting.",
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
