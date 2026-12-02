import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { brandColors } from "@/brand/colors";
import { loadResonoryPrimaryDisplay } from "@/brand/image-font";

export const alt =
  "Resonory: Everything you save online, back when you need it. Join the waitlist at resonory.com.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The v2 kit's horizontal lockup, off-white on a transparent ground, read at build time. */
const LOCKUP_SVG =
  "../../assets/Resonory-Logo-v2/02-Horizontal-Lockup/SVG/resonory-horizontal_light_transparent.svg";
/**
 * The file's viewBox (892.15 by 110) stops at the baseline, which cuts off the
 * "y" descender (it reaches 138.11), so the frame is extended to hold it.
 */
const LOCKUP_VIEW_BOX = "0 0 892.15 138.11";
const LOCKUP_ASPECT = 892.15 / 138.11;
/** The mark's height (110 units) is 44px, so the frame is 44 × 138.11 / 110 tall. */
const LOCKUP_HEIGHT = Math.round((44 * 138.11) / 110);

/** The link preview for social shares and chats: the v2 lockup over the hero headline. */
export default async function OpengraphImage() {
  const [font, lockup] = await Promise.all([
    loadResonoryPrimaryDisplay(),
    readFile(join(process.cwd(), LOCKUP_SVG)),
  ]);
  const lockupSvg = lockup
    .toString("utf8")
    .replace(/viewBox="[^"]*"/, `viewBox="${LOCKUP_VIEW_BOX}"`)
    .replace(/ width="[^"]*" height="[^"]*"/, "");
  const lockupSrc = `data:image/svg+xml;base64,${Buffer.from(lockupSvg).toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        backgroundColor: brandColors.canvas,
        color: brandColors.textHeading,
        fontFamily: "Resonory Primary",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse draws a plain <img>. */}
      <img
        src={lockupSrc}
        alt=""
        width={Math.round(LOCKUP_HEIGHT * LOCKUP_ASPECT)}
        height={LOCKUP_HEIGHT}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
        <div
          style={{
            display: "flex",
            maxWidth: 960,
            fontSize: 80,
            lineHeight: 1.06,
            letterSpacing: -0.8,
          }}
        >
          Everything you save online, back when you need it
        </div>
        <div style={{ display: "flex", fontSize: 30, color: brandColors.textSecondary }}>
          Join the waitlist at resonory.com
        </div>
      </div>
    </div>,
    { ...size, fonts: [font] },
  );
}
