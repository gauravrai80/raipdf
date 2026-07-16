import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compress PDF - Reduce PDF File Size Online | RaiPDF",
  description: "Reduce the file size of your PDF documents online for free while maintaining maximum visual quality. Perfect for email attachments.",
  keywords: ["Compress PDF","reduce PDF size","compress PDF online","shrink PDF file"],
  openGraph: {
    title: "Compress PDF - Reduce PDF File Size Online | RaiPDF",
    description: "Reduce the file size of your PDF documents online for free while maintaining maximum visual quality. Perfect for email attachments.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/compress",
  }
};

export default function CompressLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Compress PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Reduce the file size of your PDF documents online for free while maintaining maximum visual quality. Perfect for email attachments.",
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
