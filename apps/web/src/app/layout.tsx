import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import "./globals.css";

/** DESIGN.md's sans, self-hosted from the UI package: every sentence and headline. */
const resonoryPrimary = localFont({
  src: "../../../../packages/ui/fonts/Resonory-primary.woff2",
  weight: "200 800",
  style: "normal",
  display: "swap",
  variable: "--font-resonory-primary",
});

/** DESIGN.md's mono, for recorded values only (a domain, a URL, a time, a count, a key). */
const geistMono = localFont({
  src: "../../../../packages/ui/fonts/Geist-mono.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "Universal Save",
  description: "Save anything you find online and let it resurface when it matters.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${resonoryPrimary.variable} ${geistMono.variable}`}>
      <body className="min-h-dvh bg-canvas font-sans text-text-heading antialiased">
        <nav>
          <Link href="/">Feed</Link>
          <Link href="/save">Save</Link>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
