import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/toaster";
import "./globals.css";

/** DESIGN.md's sans, self-hosted from the UI package: every sentence and headline. */
const resonoryPrimary = localFont({
  src: "../../../../packages/ui/fonts/Resonory-primary.woff2",
  weight: "200 800",
  style: "normal",
  display: "swap",
  variable: "--font-resonory-primary",
});

export const metadata: Metadata = {
  title: "Resonory",
  description: "Save anything you find online and let it resurface when it matters.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${resonoryPrimary.variable}`}>
      <body className="min-h-dvh bg-canvas font-sans text-text-heading antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
