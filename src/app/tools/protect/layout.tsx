import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Protect PDF - Encrypt PDF with Password Online | RaiPDF",
  description: "Encrypt and secure your PDF documents with a strong password. Restrict unauthorized opening, copying, editing, or printing.",
  keywords: ["Protect PDF","encrypt PDF online","add password to PDF","secure PDF document"],
  openGraph: {
    title: "Protect PDF - Encrypt PDF with Password Online | RaiPDF",
    description: "Encrypt and secure your PDF documents with a strong password. Restrict unauthorized opening, copying, editing, or printing.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/protect",
  }
};

export default function ProtectLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Protect PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Encrypt and secure your PDF documents with a strong password. Restrict unauthorized opening, copying, editing, or printing.",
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
