import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Remove PDF Pages - Delete Pages from PDF Online | RaiPDF",
  description: "Delete specific, unwanted pages from a PDF document to clean up content and trim file size in one click.",
  keywords: ["remove PDF pages","delete page from PDF","cut pages from PDF","trim PDF online"],
  openGraph: {
    title: "Remove PDF Pages - Delete Pages from PDF Online | RaiPDF",
    description: "Delete specific, unwanted pages from a PDF document to clean up content and trim file size in one click.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/remove-pages",
  }
};

export default function RemovePagesLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Remove PDF Pages",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Delete specific, unwanted pages from a PDF document to clean up content and trim file size in one click.",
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
