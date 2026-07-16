import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign PDF - Fill & Sign PDF Documents Online | RaiPDF",
  description: "Draw, type, or upload an image of your signature to sign off on PDFs. Fill forms, add dates, and sign documents securely in seconds.",
  keywords: ["Sign PDF","e-sign PDF online","digital signature PDF","fill and sign PDF","free electronic signature"],
  openGraph: {
    title: "Sign PDF - Fill & Sign PDF Documents Online | RaiPDF",
    description: "Draw, type, or upload an image of your signature to sign off on PDFs. Fill forms, add dates, and sign documents securely in seconds.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/sign",
  }
};

export default function SignLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Sign PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Draw, type, or upload an image of your signature to sign off on PDFs. Fill forms, add dates, and sign documents securely in seconds.",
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
