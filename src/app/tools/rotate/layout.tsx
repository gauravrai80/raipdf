import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rotate PDF - Rotate PDF Pages Online for Free | RaiPDF",
  description: "Rotate one, multiple, or all pages within a PDF file. Flip pages portrait or landscape and save your changes permanently.",
  keywords: ["Rotate PDF","rotate PDF pages online","flip PDF page","change PDF orientation"],
  openGraph: {
    title: "Rotate PDF - Rotate PDF Pages Online for Free | RaiPDF",
    description: "Rotate one, multiple, or all pages within a PDF file. Flip pages portrait or landscape and save your changes permanently.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/rotate",
  }
};

export default function RotateLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Rotate PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Rotate one, multiple, or all pages within a PDF file. Flip pages portrait or landscape and save your changes permanently.",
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
