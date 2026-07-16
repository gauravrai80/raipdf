import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Edit PDF - Free Online PDF Editor & Annotation Tool | RaiPDF",
  description: "Edit PDF documents online. Add custom text, images, shapes, highlight sections, sign pages, and draw freehand in your workspace.",
  keywords: ["edit PDF online","free PDF editor","modify PDF pages","write on PDF","annotate PDF"],
  openGraph: {
    title: "Edit PDF - Free Online PDF Editor & Annotation Tool | RaiPDF",
    description: "Edit PDF documents online. Add custom text, images, shapes, highlight sections, sign pages, and draw freehand in your workspace.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/edit",
  }
};

export default function EditLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Edit PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Edit PDF documents online. Add custom text, images, shapes, highlight sections, sign pages, and draw freehand in your workspace.",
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
