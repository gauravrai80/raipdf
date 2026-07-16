import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Add Text to PDF - Write and Type on PDF Online | RaiPDF",
  description: "Insert text annotations, notes, and comments into your PDF documents. Choose custom fonts, sizes, and colors easily.",
  keywords: ["add text to PDF","type on PDF","write on PDF online","insert text PDF","free PDF editor"],
  openGraph: {
    title: "Add Text to PDF - Write and Type on PDF Online | RaiPDF",
    description: "Insert text annotations, notes, and comments into your PDF documents. Choose custom fonts, sizes, and colors easily.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/add-text",
  }
};

export default function AddTextLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Add Text to PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Insert text annotations, notes, and comments into your PDF documents. Choose custom fonts, sizes, and colors easily.",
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
