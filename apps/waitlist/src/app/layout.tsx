import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import localFont from "next/font/local";
import { SmoothScroll } from "@/motion/smooth-scroll";
import "./globals.css";

/** DESIGN.md's sans, self-hosted from the UI package: every line on the page. */
const resonoryPrimary = localFont({
  src: "../../../../packages/ui/fonts/Resonory-primary.woff2",
  weight: "200 800",
  style: "normal",
  display: "swap",
  variable: "--font-resonory-primary",
});

const title = "Resonory · Everything you save online, back when you need it";
/** The hero paragraph, word for word, so a share says what the page says. */
const description =
  "Resonory keeps the articles, posts and videos you save, then hands them back while you browse or work on something related. No folders, no searching.";

export const metadata: Metadata = {
  metadataBase: new URL("https://resonory.com"),
  title,
  description,
  robots: { index: true, follow: true },
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Resonory",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={resonoryPrimary.variable}>
      <body className="min-h-dvh bg-canvas font-sans text-text-heading antialiased">
        <a
          href="#main"
          className="sr-only rounded-full bg-text-heading px-3 py-2 text-sm font-semibold text-canvas focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-text-heading"
        >
          Skip to content
        </a>
        <SmoothScroll />
        {children}
        {/* Vercel Web Analytics is cookieless, so there is no cookie banner. */}
        <Analytics />
      </body>
    </html>
  );
}
