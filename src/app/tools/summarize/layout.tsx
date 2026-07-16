import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI PDF Summarizer - Summarize PDF Documents Online | RaiPDF",
  description: "Instantly summarize PDF documents, articles, and long files with AI. Extract key bullet points, insights, and summaries in seconds.",
  keywords: ["AI PDF Summarizer","summarize PDF online","extract key points from PDF","PDF summary tool"],
  openGraph: {
    title: "AI PDF Summarizer - Summarize PDF Documents Online | RaiPDF",
    description: "Instantly summarize PDF documents, articles, and long files with AI. Extract key bullet points, insights, and summaries in seconds.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/summarize",
  }
};

export default function SummarizeLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "AI PDF Summarizer",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Instantly summarize PDF documents, articles, and long files with AI. Extract key bullet points, insights, and summaries in seconds.",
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
