import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

/**
 * Atkinson Hyperlegible — designed by the Braille Institute for maximum
 * legibility. Only 400 and 700 exist; headings use 700 (font-bold).
 * `display: "swap"` shows the system fallback immediately, then swaps.
 */
const atkinson = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: "normal",
  display: "swap",
  variable: "--font-atkinson",
  fallback: ["Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  title: "Antony Helping Hand — Snow Shovelling & Snow Removal",
  description:
    "Friendly, reliable snow shovelling and snow removal for driveways, walkways and front steps. Hand-cleared, with a flat price confirmed before the snow starts. Call Antony Helping Hand at (555) 555-0123.",
  applicationName: "Antony Helping Hand",
  authors: [{ name: "Antony Helping Hand" }],
  keywords: [
    "snow shovelling",
    "snow removal",
    "driveway shovelling",
    "walkway clearing",
    "senior snow removal",
    "Antony Helping Hand",
  ],
  openGraph: {
    title: "Antony Helping Hand — Snow Shovelling & Snow Removal",
    description:
      "Friendly, reliable snow shovelling for your driveway, steps and walkway. Snow cleared. Worry gone.",
    type: "website",
    locale: "en_CA",
    siteName: "Antony Helping Hand",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F5FAF1",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${atkinson.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        {/* First focusable element on the page: lets keyboard users jump past the header */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
