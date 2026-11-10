import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PageLoadingBar } from "@/components/page-loading-bar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://billr-woad.vercel.app"),
  title: {
    default: "Billr",
    template: "%s · Billr",
  },
  description:
    "Create and send invoices with VAT/Mushak support. Built for freelancers billing global clients.",
  openGraph: {
    title: "Billr",
    description:
      "Create and send invoices with VAT/Mushak support. Built for freelancers billing global clients.",
    url: "https://billr-woad.vercel.app",
    siteName: "Billr",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Billr",
    description:
      "Create and send invoices with VAT/Mushak support. Built for freelancers billing global clients.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <PageLoadingBar />
        {children}
      </body>
    </html>
  );
}
