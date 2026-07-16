import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Add Page Numbers to PDF - Customize PDF Pagination | RaiPDF",
  description: "Number PDF pages automatically. Select header or footer placement, custom numbering formats, font styles, and starting page ranges.",
  keywords: ["add page numbers to PDF","number PDF pages","PDF pagination tool","insert page numbers online"],
  openGraph: {
    title: "Add Page Numbers to PDF - Customize PDF Pagination | RaiPDF",
    description: "Number PDF pages automatically. Select header or footer placement, custom numbering formats, font styles, and starting page ranges.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/page-numbers",
  }
};

export default function PageNumbersLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Add Page Numbers to PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Number PDF pages automatically. Select header or footer placement, custom numbering formats, font styles, and starting page ranges.",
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
