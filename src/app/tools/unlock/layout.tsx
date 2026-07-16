import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Unlock PDF - Remove PDF Password Security | RaiPDF",
  description: "Decrypt and remove password security from protected PDFs. Instant decryption for printing, copying, and editing restriction removal.",
  keywords: ["Unlock PDF","remove PDF password","decrypt PDF online","unlock password protected PDF"],
  openGraph: {
    title: "Unlock PDF - Remove PDF Password Security | RaiPDF",
    description: "Decrypt and remove password security from protected PDFs. Instant decryption for printing, copying, and editing restriction removal.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/unlock",
  }
};

export default function UnlockLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Unlock PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Decrypt and remove password security from protected PDFs. Instant decryption for printing, copying, and editing restriction removal.",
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
