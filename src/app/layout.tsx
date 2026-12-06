import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const TITLE = "Q-Shield // Bitcoin Quantum Exposure Terminal";
const DESCRIPTION =
  "Watch-only institutional security terminal to verify whether Bitcoin mainnet public keys are hash-shielded or exposed, estimate UTXO sweep costs, and plan post-quantum custody.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://q-shield.vercel.app"
  ),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Q-Shield",
  keywords: [
    "Bitcoin",
    "Quantum Computing",
    "Post-Quantum Cryptography",
    "BIP-360",
    "BIP-361",
    "Taproot",
    "SegWit",
    "Bitcoin Custody",
    "Watch-Only Audit",
  ],
  openGraph: {
    type: "website",
    siteName: "Q-Shield",
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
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
      <body className="min-h-full bg-[#050608] text-[#F5F5F7] font-sans selection:bg-[#F7931A]/25 selection:text-[#F5F5F7]">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
