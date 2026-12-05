import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { brandColors } from "@/brand/colors";
import { IMAGE_DISPLAY_FONT, IMAGE_TEXT_FONT, loadResonoryImageFonts } from "@/brand/image-font";

export const alt =
  "Resonory: Everything you save online, back when you need it. A forgotten save, A guide to deep, focused work, comes back above a waitlist signup.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The hero's Item photo as a PNG: `ImageResponse` can't read the page's
 * `public/photos/hero-deep-work.webp`, so `brand/images/` keeps a copy.
 */
const ITEM_PHOTO = "src/brand/images/hero-deep-work.png";

/** The v2 logo's symbol, the same path `LogoMark` draws in the header. */
const LOGO_MARK_PATH =
  "M33.5 0L117.5 0C136 0 151 15 151 33.5C151 52 136 67 117.5 67L33.5 67C15 67 0 52 0 33.5C0 15 15 0 33.5 0ZM81.5 43L165.5 43C184 43 199 58 199 76.5C199 95 184 110 165.5 110L81.5 110C63 110 48 95 48 76.5C48 58 63 43 81.5 43Z";

/**
 * Satori lays text out as flex items, so lines can't wrap around an inline
 * span or balance themselves. Each block's lines are set by hand, broken
 * where the page breaks them at desktop width.
 */
const HEADLINE = ["Everything you", "save online, back", "when you need it"];
const LEAD = [
  "Resonory keeps the articles, posts and videos you save, then",
  "hands them back while you browse or work on something",
  "related. No folders, no searching.",
];

/**
 * The link preview for social shares and chats: the page's hero, drawn at its
 * desktop size. The logo mark sits top left as in the header; the forgotten
 * save rests on its last frame ("back now", the dot on its corner) above the
 * headline, the paragraph, the signup form and the privacy line.
 */
export default async function OpengraphImage() {
  const [fonts, photo] = await Promise.all([
    loadResonoryImageFonts(),
    readFile(join(process.cwd(), ITEM_PHOTO)),
  ]);
  const photoSrc = `data:image/png;base64,${photo.toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: brandColors.canvas,
        fontFamily: IMAGE_TEXT_FONT,
      }}
    >
      {/* The header's mark: 22px tall, inset as SiteNav insets it. */}
      <svg
        viewBox="0 0 199 110"
        width={40}
        height={22}
        style={{ position: "absolute", top: 35, left: 67 }}
      >
        <path fill={brandColors.textHeading} fillRule="evenodd" d={LOGO_MARK_PATH} />
      </svg>

      {/* The forgotten save, at rest. */}
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 28,
          padding: "8px 14px 8px 8px",
          borderRadius: 12,
          border: `1px solid ${brandColors.hairline}`,
          backgroundColor: brandColors.surfaceCard,
          boxShadow: "0 16px 32px -18px rgba(0, 0, 0, 0.9)",
        }}
      >
        <img
          src={photoSrc}
          alt=""
          width={44}
          height={44}
          style={{ borderRadius: 8, objectFit: "cover" }}
        />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 14,
              lineHeight: "20px",
              fontWeight: 600,
              letterSpacing: -0.21,
              color: brandColors.textHeading,
            }}
          >
            A guide to deep, focused work
          </div>
          <div style={{ fontSize: 13, lineHeight: "20px", color: brandColors.textSecondary }}>
            Saved 8 months ago · back now
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            top: -7,
            right: -7,
            width: 16,
            height: 16,
            borderRadius: 8,
            border: `3px solid ${brandColors.canvas}`,
            backgroundColor: brandColors.accent,
          }}
        />
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          fontFamily: IMAGE_DISPLAY_FONT,
          fontSize: 60,
          lineHeight: 1.06,
          letterSpacing: -0.6,
          color: brandColors.textHeading,
        }}
      >
        {HEADLINE.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          marginTop: 20,
          fontSize: 17,
          lineHeight: "28px",
          color: brandColors.textBody,
        }}
      >
        {LEAD.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>

      {/* The signup form, empty. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: 480,
          marginTop: 40,
          padding: "6px 6px 6px 16px",
          borderRadius: 14,
          border: `1px solid ${brandColors.controlBorder}`,
          backgroundColor: brandColors.surfaceCard,
        }}
      >
        <div style={{ fontSize: 15, lineHeight: "24px", color: brandColors.textMuted }}>
          you@example.com
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: 40,
            padding: "0 16px",
            borderRadius: 10,
            backgroundColor: brandColors.accent,
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: -0.21,
            color: brandColors.onAccent,
          }}
        >
          Join the waitlist
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          marginTop: 16,
          fontSize: 13,
          lineHeight: "20px",
          color: brandColors.textMuted,
        }}
      >
        <div style={{ display: "flex" }}>
          Your library is&nbsp;
          <span style={{ fontWeight: 600, color: brandColors.textHeading }}>private to you</span>.
          We never sell your saves or
        </div>
        <div>show them to anyone.</div>
      </div>
    </div>,
    { ...size, fonts },
  );
}
