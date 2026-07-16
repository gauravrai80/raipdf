import type { Metadata } from "next";
import { Inter, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/components/auth-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "./providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://raipdf.netlify.app"),
  alternates: {
    canonical: "/",
  },
  title: "RaiPDF - AI Powered PDF Workspace",
  description: "Merge, convert, compress, edit and secure PDFs with powerful AI tools built for modern workflows. Experience unparalleled speed and security.",
  keywords: ["PDF", "AI PDF Editor", "Merge PDF", "Compress PDF", "PDF Converter", "OCR", "PDF Tools"],
  authors: [{ name: "RaiPDF" }],
  openGraph: {
    title: "RaiPDF - All your PDF tools in one beautiful workspace",
    description: "Merge, convert, compress, edit and secure PDFs with powerful AI tools.",
    url: "https://raipdf.netlify.app",
    siteName: "RaiPDF",
    locale: "en_US",
    type: "website",
  },
  icons: {
    icon: "/favicon.ico",
  },
  verification: {
    google: "v4mc2K15LKYT5JTy0WpZQkhM5n_I_rSNdno7opazdkM",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${geistSans.variable} ${geistMono.variable} min-h-screen font-sans antialiased bg-mesh`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <TooltipProvider>
              <Providers>
                {children}
                <Toaster />
              </Providers>
            </TooltipProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
