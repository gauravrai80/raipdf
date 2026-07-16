import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Organize PDF - Reorder, Rotate & Delete PDF Pages | RaiPDF",
  description: "Manage your PDF layout. Reorder, rotate, delete, or insert pages in your PDF workspace with an interactive visual preview.",
  keywords: ["Organize PDF","reorder PDF pages","arrange PDF","delete PDF pages","manage PDF layout"],
  openGraph: {
    title: "Organize PDF - Reorder, Rotate & Delete PDF Pages | RaiPDF",
    description: "Manage your PDF layout. Reorder, rotate, delete, or insert pages in your PDF workspace with an interactive visual preview.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/organize",
  }
};

export default function OrganizeLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Organize PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Manage your PDF layout. Reorder, rotate, delete, or insert pages in your PDF workspace with an interactive visual preview.",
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
