import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Annotate PDF - Highlight, Draw, & Markup PDF Online | RaiPDF",
  description: "Highlight text, underline items, strikeout pages, and add comments or freehand drawings directly on your PDF documents.",
  keywords: ["annotate PDF","highlight PDF","draw on PDF","PDF markup tool","underline PDF online"],
  openGraph: {
    title: "Annotate PDF - Highlight, Draw, & Markup PDF Online | RaiPDF",
    description: "Highlight text, underline items, strikeout pages, and add comments or freehand drawings directly on your PDF documents.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/annotate",
  }
};

export default function AnnotateLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Annotate PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Highlight text, underline items, strikeout pages, and add comments or freehand drawings directly on your PDF documents.",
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
