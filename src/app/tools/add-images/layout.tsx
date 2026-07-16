import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Add Images to PDF - Insert Photos & Images Online | RaiPDF",
  description: "Upload and place images (JPG, PNG, WebP) inside your PDF pages. Resize, reposition, and optimize images directly in your browser.",
  keywords: ["add image to PDF","insert image into PDF","place photo in PDF","PDF editor upload image"],
  openGraph: {
    title: "Add Images to PDF - Insert Photos & Images Online | RaiPDF",
    description: "Upload and place images (JPG, PNG, WebP) inside your PDF pages. Resize, reposition, and optimize images directly in your browser.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/add-images",
  }
};

export default function AddImagesLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Add Images to PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Upload and place images (JPG, PNG, WebP) inside your PDF pages. Resize, reposition, and optimize images directly in your browser.",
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
