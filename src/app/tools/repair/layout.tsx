import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Repair PDF - Fix and Recover Corrupted PDF Files | RaiPDF",
  description: "Fix and rebuild corrupted, damaged, or unreadable PDF files. Recover text, images, and structure from broken documents.",
  keywords: ["Repair PDF","fix corrupted PDF","recover damaged PDF","broken PDF file recovery"],
  openGraph: {
    title: "Repair PDF - Fix and Recover Corrupted PDF Files | RaiPDF",
    description: "Fix and rebuild corrupted, damaged, or unreadable PDF files. Recover text, images, and structure from broken documents.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/repair",
  }
};

export default function RepairLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Repair PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Fix and rebuild corrupted, damaged, or unreadable PDF files. Recover text, images, and structure from broken documents.",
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
