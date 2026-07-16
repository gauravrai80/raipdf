import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF to JPG - Extract PDF Pages as Images Online | RaiPDF",
  description: "Extract pages of a PDF document as high-resolution JPG or PNG images. Save individual pages or download them all in a ZIP archive.",
  keywords: ["PDF to JPG","convert PDF to images","PDF to PNG","extract images from PDF"],
  openGraph: {
    title: "PDF to JPG - Extract PDF Pages as Images Online | RaiPDF",
    description: "Extract pages of a PDF document as high-resolution JPG or PNG images. Save individual pages or download them all in a ZIP archive.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/pdf-to-jpg",
  }
};

export default function PdfToJpgLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "PDF to JPG",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Extract pages of a PDF document as high-resolution JPG or PNG images. Save individual pages or download them all in a ZIP archive.",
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
