import { describe, expect, it } from "vitest";
import { buildWelcomeEmail, EMAIL_LOGO_URL } from "./welcome-email";

const HEADLINE = "You're on the list";
const FIRST_LINE =
  "Thanks for joining. You save things because they matter; Resonory makes sure they come back when you need them.";
const SECOND_LINE = "We'll email you once more, when early access opens. Nothing else.";
const PREHEADER = "One more email when early access opens. Nothing else.";
const LINES = [HEADLINE, FIRST_LINE, SECOND_LINE, "Sourav Sanjay", "Founder, Resonory"];

/** The HTML escapes apostrophes, so compare the decoded text. */
const decoded = (html: string) => html.replaceAll("&#39;", "'");

describe("buildWelcomeEmail", () => {
  it("has the subject", () => {
    expect(buildWelcomeEmail("ada@example.com").subject).toBe("You're on the Resonory waitlist");
  });

  it("carries the headline, message and sign-off in both versions", () => {
    const { html, text } = buildWelcomeEmail("ada@example.com");

    for (const line of LINES) {
      expect(text).toContain(line);
      expect(decoded(html)).toContain(line);
    }
  });

  it("gives the plain-text version the same words, in order", () => {
    const { text } = buildWelcomeEmail("ada@example.com");

    expect(text).toBe(
      [
        HEADLINE,
        "",
        FIRST_LINE,
        "",
        SECOND_LINE,
        "",
        "Sourav Sanjay",
        "Founder, Resonory",
        "",
      ].join("\n"),
    );
  });

  it("shows the preheader in the inbox but hides it in the message", () => {
    const { html } = buildWelcomeEmail("ada@example.com");

    expect(decoded(html)).toMatch(new RegExp(`<div style="display:none;[^"]*">${PREHEADER}</div>`));
  });

  it("puts the second sentence in its own paragraph", () => {
    const { html } = buildWelcomeEmail("ada@example.com");

    expect(decoded(html)).toMatch(new RegExp(`>${FIRST_LINE}</p>\\n<p [^>]*>${SECOND_LINE}</p>`));
  });

  it("has no links or tracking, and its only external reference is the logo", () => {
    const { html, text } = buildWelcomeEmail("ada@example.com");

    expect(html).not.toMatch(/<a[\s>]|<link|<script|href=|<iframe/i);
    // One image, the logo, from the site itself; no tracking pixel.
    expect(html.match(/<img[^>]*>/gi)).toHaveLength(1);
    expect(html.match(/https?:\/\/[^"'\s)]+/gi)).toEqual([EMAIL_LOGO_URL]);
    expect(text).not.toMatch(/https?:\/\//i);
  });

  it("shows the v2 horizontal lockup from the app's brand folder", () => {
    const { html } = buildWelcomeEmail("ada@example.com");

    expect(EMAIL_LOGO_URL).toBe("https://resonory.com/brand/email-logo.png");
    expect(html).toMatch(/<img [^>]*alt="Resonory"/);
    // The v2 lockup is about 8:1, so 152px wide is 19px tall.
    expect(html).toMatch(/<img [^>]*width="152" height="19"/);
  });

  it("sets everything in Resonory Primary with Helvetica and Arial behind it", () => {
    const { html } = buildWelcomeEmail("ada@example.com");
    const stack = "font-family:'Resonory Primary',Helvetica,Arial,sans-serif";

    expect(html.match(/<p [^>]*>/g)?.every((tag) => tag.includes(stack))).toBe(true);
    expect(html).not.toMatch(/Geist/);
  });

  it("uses DESIGN.md's solid email colours over the canvas, never alpha", () => {
    const { html } = buildWelcomeEmail("ada@example.com");
    const coloured = (text: string, colour: string) =>
      new RegExp(`<p [^>]*color:${colour};[^>]*>${text}</p>`, "i").test(decoded(html));

    expect(html).toContain('bgcolor="#131211"');
    expect(coloured(HEADLINE, "#FCFCFC")).toBe(true);
    expect(coloured(FIRST_LINE, "#B7B7B6")).toBe(true);
    expect(coloured(SECOND_LINE, "#B7B7B6")).toBe(true);
    expect(coloured("Sourav Sanjay", "#FCFCFC")).toBe(true);
    expect(coloured("Founder, Resonory", "#858585")).toBe(true);
    // Every colour is a six-digit hex: no alpha, no rgba, no variables.
    expect(
      decoded(html)
        .match(/#[0-9a-f]+\b/gi)
        ?.every((hex) => hex.length === 7),
    ).toBe(true);
    expect(html).not.toMatch(/rgba|var\(/i);
  });

  it("is dark-only, so mail apps that respect it don't invert it", () => {
    const { html } = buildWelcomeEmail("ada@example.com");

    expect(html).toContain('<meta name="color-scheme" content="dark">');
    expect(html).toContain('<meta name="supported-color-schemes" content="dark">');
    expect(html).toContain(":root { color-scheme: dark; }");
  });

  it("sits in a 600px column straight on the canvas, centred, with no card", () => {
    const { html } = buildWelcomeEmail("ada@example.com");

    expect(html).toContain("max-width:600px");
    expect(html).not.toContain("#1D1C1B");
    expect(html).not.toMatch(/border-radius/);
    expect(html).toContain("margin:0 auto");
    expect(html.match(/<p [^>]*text-align:center/g)).toHaveLength(5);
  });

  it("does not ask the reader to reply to be removed", () => {
    const { html, text } = buildWelcomeEmail("ada@example.com");

    expect(`${html} ${text}`).not.toMatch(/reply/i);
  });

  it("never puts the recipient's address in the message", () => {
    const { html, text } = buildWelcomeEmail('"><img src=x onerror=alert(1)>@example.com');

    expect(html.match(/<img/gi)).toHaveLength(1); // the logo, nothing the address could inject
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("@example.com");
    expect(text).not.toContain("@example.com");
  });
});
