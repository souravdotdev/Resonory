import { brandColors } from "@/brand/colors";
import type { EmailMessage } from "./email-sender";

const SUBJECT = "You're on the Resonory waitlist";
/** Shown by mail apps beside the subject in the inbox list; hidden in the message. */
const PREHEADER = "One more email when early access opens. Nothing else.";
const HEADLINE = "You're on the list";
/** Two paragraphs: why Resonory, then the promise of one more email. */
const BODY = [
  "Thanks for joining. You save things because they matter; Resonory makes sure they come back when you need them.",
  "We'll email you once more, when early access opens. Nothing else.",
] as const;
const SIGNATURE_NAME = "Sourav Sanjay";
const SIGNATURE_ROLE = "Founder, Resonory";

/**
 * The v2 horizontal lockup (light, transparent) the email shows, served from
 * the app's public brand folder. It is the email's only external reference:
 * no links, no tracking.
 */
export const EMAIL_LOGO_URL = "https://resonory.com/brand/email-logo.png";

/*
 * DESIGN.md's Emails section: tables, inline styles and solid hex colours (no
 * alpha, no variables). Body is its token worked out as a solid value over the
 * canvas. Most mail apps don't load the web font, so Helvetica and Arial are
 * the design, not an accident.
 */
const SANS = "'Resonory Primary',Helvetica,Arial,sans-serif";
const BODY_COLOUR = "#B7B7B6";
const CANVAS = brandColors.canvas;
const PRIMARY = brandColors.textHeading;
const TERTIARY = brandColors.textMuted;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function paragraph(style: string, content: string): string {
  return `<p style="${style}text-align:center;font-family:${SANS};">${escapeHtml(content)}</p>`;
}

/**
 * The Welcome email for a new Waitlist Entry: dark like the product, a single
 * 600px column straight on the canvas, the logo, the headline, two short
 * paragraphs and the founder's signature, all centred. No links and no
 * tracking. The address only says who it is sent to; it never appears in the
 * message, so there is nothing to escape in the HTML.
 */
export function buildWelcomeEmail(recipient: string): EmailMessage {
  const text = [HEADLINE, "", BODY[0], "", BODY[1], "", SIGNATURE_NAME, SIGNATURE_ROLE, ""].join(
    "\n",
  );

  const bodyStyle = `max-width:480px;font-size:15px;line-height:24px;color:${BODY_COLOUR};`;

  const html = [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta name="color-scheme" content="dark">',
    '<meta name="supported-color-schemes" content="dark">',
    `<title>${escapeHtml(SUBJECT)}</title>`,
    "<style>",
    ":root { color-scheme: dark; }",
    "@media (max-width:600px) { .email-container { padding:16px !important; } }",
    "</style>",
    "</head>",
    `<body bgcolor="${CANVAS}" style="margin:0;padding:0;background:${CANVAS};">`,
    `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${CANVAS};">${escapeHtml(PREHEADER)}</div>`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${CANVAS}" style="background:${CANVAS};">`,
    '<tr><td align="center">',
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">',
    '<tr><td class="email-container" align="center" style="padding:32px;text-align:center;">',
    `<img src="${EMAIL_LOGO_URL}" width="152" height="19" alt="Resonory" style="display:block;margin:0 auto;border:0;outline:none;height:19px;width:152px;">`,
    paragraph(
      `margin:32px auto 0;font-size:28px;line-height:1.2;font-weight:600;color:${PRIMARY};`,
      HEADLINE,
    ),
    paragraph(`margin:12px auto 0;${bodyStyle}`, BODY[0]),
    paragraph(`margin:12px auto 0;${bodyStyle}`, BODY[1]),
    paragraph(
      `margin:32px auto 0;font-size:24px;line-height:1.2;font-weight:700;color:${PRIMARY};`,
      SIGNATURE_NAME,
    ),
    paragraph(
      `margin:4px auto 0;font-size:13px;line-height:1.4;color:${TERTIARY};`,
      SIGNATURE_ROLE,
    ),
    "</td></tr>",
    "</table>",
    "</td></tr>",
    "</table>",
    "</body>",
    "</html>",
  ].join("\n");

  return { to: recipient, subject: SUBJECT, html, text };
}
