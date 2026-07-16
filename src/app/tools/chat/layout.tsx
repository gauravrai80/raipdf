import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chat with PDF - AI PDF Document Assistant | RaiPDF",
  description: "Ask questions, extract data points, and chat directly with your PDF documents using our advanced AI-powered assistant.",
  keywords: ["Chat with PDF","AI PDF Assistant","PDF Chatbot","read PDF with AI","extract PDF data"],
  openGraph: {
    title: "Chat with PDF - AI PDF Document Assistant | RaiPDF",
    description: "Ask questions, extract data points, and chat directly with your PDF documents using our advanced AI-powered assistant.",
    type: "website",
  },
  alternates: {
    canonical: "/tools/chat",
  }
};

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD structured schema markup for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Chat with PDF",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Ask questions, extract data points, and chat directly with your PDF documents using our advanced AI-powered assistant.",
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
