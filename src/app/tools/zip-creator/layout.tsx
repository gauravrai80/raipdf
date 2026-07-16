import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Zip Creator - Compress Files into ZIP Archive | RaiPDF",
  description: "Compress files, images, documents, and folders into a ZIP archive, preserving directory structure and reducing package sizes.",
  keywords: ["Zip Creator","compress to ZIP online","create ZIP file","ZIP package builder"],
  openGraph: {
    title: "Zip Creator - Compress Files into ZIP Archive | RaiPDF",
    description: "Compress files, images, documents, and folders into a ZIP archive, preserving directory structure and reducing package sizes.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/zip-creator",
  }
};

export default function ZipCreatorLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Zip Creator",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Compress files, images, documents, and folders into a ZIP archive, preserving directory structure and reducing package sizes.",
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
