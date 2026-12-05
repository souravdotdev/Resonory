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
 * Satori lays text out as flex items, so lines can't balance themselves. The
 * headline's lines are set by hand, broken where the page breaks them at
 * desktop width.
 */
const HEADLINE = ["Everything you", "save online, back", "when you need it"];

/**
 * The link preview for social shares and chats: the page's hero, cut to what
 * still reads at preview size. X, LinkedIn and Slack show the card about
 * 500px wide, so the paragraph, the email field and the privacy line are left
 * out, and the rest is drawn about 1.3 times its desktop size. The mark sits
 * top left with resonory.com beside it, since nothing in a preview can be
 * clicked; the forgotten save rests on its last frame ("back now", the dot on
 * its corner) above the headline and the "Join the waitlist" button.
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
      {/* The header's mark, with the address beside it. */}
      <div
        style={{
          position: "absolute",
          top: 44,
          left: 56,
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
      >
        <svg viewBox="0 0 199 110" width={51} height={28}>
          <path fill={brandColors.textHeading} fillRule="evenodd" d={LOGO_MARK_PATH} />
        </svg>
        <div
          style={{
            fontSize: 26,
            lineHeight: "32px",
            letterSpacing: -0.26,
            color: brandColors.textSecondary,
          }}
        >
          resonory.com
        </div>
      </div>

      {/* The forgotten save, at rest. */}
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: 16,
          marginBottom: 36,
          padding: "10px 18px 10px 10px",
          borderRadius: 16,
          border: `1px solid ${brandColors.hairline}`,
          backgroundColor: brandColors.surfaceCard,
          boxShadow: "0 20px 40px -22px rgba(0, 0, 0, 0.9)",
        }}
      >
        <img
          src={photoSrc}
          alt=""
          width={56}
          height={56}
          style={{ borderRadius: 10, objectFit: "cover" }}
        />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 19,
              lineHeight: "26px",
              fontWeight: 600,
              letterSpacing: -0.28,
              color: brandColors.textHeading,
            }}
          >
            A guide to deep, focused work
          </div>
          <div style={{ fontSize: 17, lineHeight: "26px", color: brandColors.textSecondary }}>
            Saved 8 months ago · back now
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            top: -9,
            right: -9,
            width: 20,
            height: 20,
            borderRadius: 10,
            border: `4px solid ${brandColors.canvas}`,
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
          fontSize: 76,
          lineHeight: 1.06,
          letterSpacing: -0.76,
          color: brandColors.textHeading,
        }}
      >
        {HEADLINE.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>

      {/* The signup form's button, alone: the empty field can't be used in a preview. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          height: 56,
          marginTop: 44,
          padding: "0 24px",
          borderRadius: 14,
          backgroundColor: brandColors.accent,
          fontSize: 19,
          fontWeight: 600,
          letterSpacing: -0.28,
          color: brandColors.onAccent,
        }}
      >
        Join the waitlist
      </div>
    </div>,
    { ...size, fonts },
  );
}
