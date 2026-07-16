import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Translate PDF - Translate PDF Files to 50+ Languages | RaiPDF",
  description: "Translate your PDF files into over 50 languages with advanced AI neural translation. Retain layout and format integrity.",
  keywords: ["Translate PDF","translate PDF online","translate document layout","multilingual PDF converter"],
  openGraph: {
    title: "Translate PDF - Translate PDF Files to 50+ Languages | RaiPDF",
    description: "Translate your PDF files into over 50 languages with advanced AI neural translation. Retain layout and format integrity.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/translate",
  }
};

export default function TranslateLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Translate PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Translate your PDF files into over 50 languages with advanced AI neural translation. Retain layout and format integrity.",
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
