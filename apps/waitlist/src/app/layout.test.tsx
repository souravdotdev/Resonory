import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import RootLayout, { metadata } from "./layout";
import { SiteNav } from "./site-nav";

// next/font only works inside the Next compiler.
vi.mock("next/font/local", () => ({
  default: () => ({ variable: "font-resonory-primary" }),
}));
vi.mock("geist/font/mono", () => ({ GeistMono: { variable: "font-geist-mono" } }));

describe("site metadata", () => {
  it("titles the page with the headline and makes it indexable", () => {
    expect(metadata.title).toBe("Resonory · Everything you save online, back when you need it");
    expect(String(metadata.metadataBase)).toBe("https://resonory.com/");
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it("describes Resonory with the hero paragraph", () => {
    expect(metadata.description).toBe(
      "Resonory keeps the articles, posts and videos you save, then hands them back while you browse or work on something related. No folders, no searching.",
    );
  });

  it("gives social previews the same title and description", () => {
    expect(metadata.openGraph).toMatchObject({
      title: "Resonory · Everything you save online, back when you need it",
      description: metadata.description,
      url: "/",
      siteName: "Resonory",
      type: "website",
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Resonory · Everything you save online, back when you need it",
      description: metadata.description,
    });
  });
});

describe("root layout", () => {
  it("makes a skip to content link the first thing keyboard focus reaches", () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <SiteNav />
        <main id="main">Hero</main>
      </RootLayout>,
    );
    const doc = new DOMParser().parseFromString(html, "text/html");

    const firstFocusable = doc.body.querySelector("a[href], button, input, [tabindex]");
    expect(firstFocusable?.textContent).toBe("Skip to content");
    expect(firstFocusable?.getAttribute("href")).toBe("#main");
  });
});
