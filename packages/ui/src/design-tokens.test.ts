import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const designMd = readFileSync(new URL("../../../DESIGN.md", import.meta.url), "utf8");
const sidecar = JSON.parse(
  readFileSync(new URL("../../../.impeccable/design.json", import.meta.url), "utf8"),
) as {
  extensions?: { colorMeta?: Record<string, { canonical?: string }> };
  components?: unknown;
  narrative?: Narrative;
};

// DESIGN.md split once: its YAML frontmatter (the tokens) and the prose body after it.
function split(markdown: string): { tokens: Record<string, unknown>; body: string } {
  const match = /^---\n(?<yaml>[\s\S]*?)\n---\n(?<body>[\s\S]*)$/.exec(markdown);
  if (match?.groups?.yaml === undefined) throw new Error("DESIGN.md has no YAML frontmatter");
  return {
    tokens: parse(match.groups.yaml) as Record<string, unknown>,
    body: match.groups.body ?? "",
  };
}

const { tokens, body: designBody } = split(designMd);

function lookup(path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (node, key) =>
        node !== null && typeof node === "object"
          ? (node as Record<string, unknown>)[key]
          : undefined,
      tokens,
    );
}

function references(node: unknown): string[] {
  if (typeof node === "string") return [...node.matchAll(/\{([^}]+)\}/g)].map((m) => m[1] ?? "");
  if (node !== null && typeof node === "object") return Object.values(node).flatMap(references);
  return [];
}

// In the prose a reference is a dotted path in braces ({colors.accent}); braces
// around anything else, such as a CSS rule, are not one.
function proseReferences(body: string): string[] {
  return [...body.matchAll(/\{([a-z][\w-]*(?:\.[\w-]+)+)\}/g)].map((m) => m[1] ?? "");
}

// DESIGN.md's frontmatter colour names, so a typo in a pair below fails type-checking.
type ColorName =
  | "canvas"
  | "surface-soft"
  | "surface-card"
  | "surface-strong"
  | "hairline"
  | "control-border"
  | "fill-hover"
  | "text-heading"
  | "text-body"
  | "text-secondary"
  | "text-muted"
  | "text-faint"
  | "accent"
  | "accent-active"
  | "accent-disabled"
  | "on-accent"
  | "success"
  | "danger";

// A colour is #rrggbb, or #rrggbbaa for the translucent white layers (the
// Translucent Layers Rule): the hairline, the Control Edge, the Hover Layer,
// Body text and the disabled accent fill.
function color(name: ColorName): string {
  const value = lookup(`colors.${name}`);
  if (typeof value !== "string" || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value)) {
    throw new Error(`colors.${name} is not a #rrggbb or #rrggbbaa colour (got ${String(value)})`);
  }
  return value;
}

const channels = (hex: string): number[] =>
  [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
const alpha = (hex: string): number => (hex.length === 9 ? parseInt(hex.slice(7, 9), 16) / 255 : 1);

// `top` laid over the opaque `base`, as the solid #rrggbb a viewer sees.
function over(top: string, base: string): string {
  const a = alpha(top);
  const [t, b] = [channels(top), channels(base)];
  return `#${t
    .map((c, i) => Math.round(a * c + (1 - a) * (b[i] ?? 0)))
    .map((c) => c.toString(16).padStart(2, "0"))
    .join("")}`;
}

// WCAG 2.x relative luminance and contrast ratio, on opaque #rrggbb colours.
function srgbChannelToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = channels(hex).map(srgbChannelToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// A pair is measured as a viewer sees it: a translucent background is laid over
// the surface it sits on (`over`), then the foreground over that.
type Pair = {
  foreground: ColorName;
  background: ColorName;
  over?: ColorName;
  minimum: number;
  role: string;
};

function pairContrast({ foreground, background, over: base }: Pair): number {
  const ground = base === undefined ? color(background) : over(color(background), color(base));
  if (alpha(ground) !== 1)
    throw new Error(`${background} is translucent; name the surface under it`);
  return contrast(over(color(foreground), ground), ground);
}

const SURFACES: ColorName[] = ["canvas", "surface-soft", "surface-card", "surface-strong"];
const TEXT_ON_EVERY_SURFACE: ColorName[] = ["text-heading", "text-body", "text-secondary"];

const onEverySurface = (foreground: ColorName, minimum: number, role: string): Pair[] =>
  SURFACES.map((background) => ({ foreground, background, minimum, role }));

const onLayerOverEverySurface = (
  foreground: ColorName,
  layer: ColorName,
  minimum: number,
  role: string,
): Pair[] => SURFACES.map((base) => ({ foreground, background: layer, over: base, minimum, role }));

// The contract: every colour pair DESIGN.md allows. Forbidden pairs (text-muted
// on surface-strong, text-faint below display size or on cards) are left out on purpose.
const ALLOWED_PAIRS: Pair[] = [
  ...TEXT_ON_EVERY_SURFACE.flatMap((text) => onEverySurface(text, 4.5, "text")),
  ...(["canvas", "surface-soft", "surface-card"] as ColorName[]).map((background) => ({
    foreground: "text-muted" as ColorName,
    background,
    minimum: 4.5,
    role: "captions and meta",
  })),
  { foreground: "text-faint", background: "canvas", minimum: 3, role: "display-size text" },
  ...onLayerOverEverySurface("text-heading", "fill-hover", 4.5, "text on hover"),
  ...onLayerOverEverySurface("text-body", "fill-hover", 4.5, "text on hover"),
  { foreground: "on-accent", background: "accent", minimum: 4.5, role: "text on accent" },
  { foreground: "on-accent", background: "accent-active", minimum: 4.5, role: "text on accent" },
  ...onEverySurface("control-border", 3, "control boundary"),
  ...onEverySurface("text-heading", 3, "focus ring"),
  ...onEverySurface("danger", 4.5, "error text"),
  ...onEverySurface("success", 4.5, "confirmation text"),
  ...onLayerOverEverySurface("text-secondary", "accent-disabled", 4.5, "disabled label"),
  { foreground: "canvas", background: "success", minimum: 4.5, role: "toolbar badge" },
  { foreground: "canvas", background: "danger", minimum: 4.5, role: "toolbar badge" },
];

// Surfaces, the accent, status colours and every text tier but Body are solid.
const SOLID: ColorName[] = [
  ...SURFACES,
  "text-heading",
  "text-secondary",
  "text-muted",
  "text-faint",
  "accent",
  "accent-active",
  "on-accent",
  "success",
  "danger",
];

type Rule = { name: string; body: string };
type Narrative = { northStar?: string; rules?: Rule[]; dos?: string[]; donts?: string[] };

// The narrative DESIGN.md's prose states: its North Star line, every
// "**The [Name] Rule.** [body]" paragraph, and its Do and Don't bullets.
function prose(body: string): Required<Narrative> {
  const northStar = /\*\*Creative North Star: "(?<name>[^"]+)"\*\*/.exec(body)?.groups?.name ?? "";
  const rules = [...body.matchAll(/^\*\*(?<name>The [^*]+? Rule)\.\*\* (?<text>.+)$/gm)].map(
    (m) => ({ name: m.groups?.name ?? "", body: m.groups?.text ?? "" }),
  );
  const bullets = (lead: string) =>
    [...body.matchAll(new RegExp(`^- (\\*\\*${lead}\\*\\* .+)$`, "gm"))].map((m) => m[1] ?? "");
  return { northStar, rules, dos: bullets("Do"), donts: bullets("Don't") };
}

const byName = (rules: Rule[]) =>
  rules.map(({ name, body }) => ({ name, body })).sort((a, b) => a.name.localeCompare(b.name));
const sorted = (lines: string[]) => [...lines].sort();

const upper = (hex: string) => hex.toUpperCase();

// Shadows and the scrim are drawn in plain black at an opacity; it is the one
// colour the sidecar may use that is not a DESIGN.md token.
const SHADOW_BLACK = "#000000";

const toHex = (channels: string[]) =>
  `#${channels.map((c) => Number(c).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

// Every colour the sidecar renders, as #RRGGBB: hex (an #rrggbbaa's alpha is
// dropped, so a translucent token matches on its colour) and rgb()/rgba() with whole-number channels, space- or comma-separated.
// A colour written any other way, such as #rgb or rgb(66% 29% 17%), comes back as
// written so the check fails on it.
function renderedColours(text: string): string[] {
  const hexes = [...text.matchAll(/#[0-9a-f]+/gi)].map(([hex]) =>
    hex.length === 7 || hex.length === 9 ? upper(hex.slice(0, 7)) : hex,
  );
  const rgbs = [...text.matchAll(/rgba?\([^)]*\)/gi)].map(([call]) => {
    const channels = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,/][^)]*)?\)$/i.exec(call);
    return channels ? toHex(channels.slice(1, 4)) : call;
  });
  return [...hexes, ...rgbs];
}

describe("Impeccable sidecar palette", () => {
  const palette = Object.fromEntries(
    Object.entries(tokens.colors as Record<string, string>).map(([name, hex]) => [
      name,
      upper(hex),
    ]),
  );

  it("gives every DESIGN.md colour, and only those, its frontmatter hex", () => {
    const colorMeta = sidecar.extensions?.colorMeta ?? {};
    const canonical = Object.fromEntries(
      Object.entries(colorMeta).map(([name, meta]) => [name, upper(meta.canonical ?? "")]),
    );

    expect(Object.keys(palette).length).toBeGreaterThan(0);
    expect(canonical).toEqual(palette);
  });

  it("uses only DESIGN.md colours in its shadows and component snippets", () => {
    const colours = renderedColours(JSON.stringify([sidecar.extensions, sidecar.components]));
    // A translucent token may also appear as its solid value over the canvas,
    // which is how emails, which can't render alpha, write it.
    const overCanvas = Object.values(palette)
      .filter((hex) => alpha(hex) !== 1)
      .map((hex) => upper(over(hex, color("canvas"))));
    const known = new Set([
      ...Object.values(palette).map((hex) => hex.slice(0, 7)),
      ...overCanvas,
      SHADOW_BLACK,
    ]);

    expect(colours.length).toBeGreaterThan(0);
    expect([...new Set(colours.filter((colour) => !known.has(colour)))]).toEqual([]);
  });
});

describe("Impeccable sidecar narrative", () => {
  const documented = prose(designBody);
  const narrative = sidecar.narrative ?? {};

  it("carries DESIGN.md's North Star", () => {
    expect(documented.northStar).not.toBe("");
    expect(narrative.northStar).toBe(documented.northStar);
  });

  it("carries every named rule word for word", () => {
    expect(documented.rules.length).toBeGreaterThan(0);
    expect(byName(narrative.rules ?? [])).toEqual(byName(documented.rules));
  });

  it("carries every Do and Don't word for word", () => {
    expect(documented.dos.length).toBeGreaterThan(0);
    expect(documented.donts.length).toBeGreaterThan(0);
    expect(sorted(narrative.dos ?? [])).toEqual(sorted(documented.dos));
    expect(sorted(narrative.donts ?? [])).toEqual(sorted(documented.donts));
  });
});

describe("DESIGN.md token contract", () => {
  it.each(ALLOWED_PAIRS)(
    "$foreground on $background (over $over) meets $minimum:1 ($role)",
    (pair) => {
      expect(pairContrast(pair)).toBeGreaterThanOrEqual(pair.minimum);
    },
  );

  it.each(SOLID)("keeps %s solid", (name) => {
    expect(alpha(color(name))).toBe(1);
  });

  it("resolves every {path.to.token} reference to a defined token", () => {
    const refs = references(tokens);
    const dangling = refs.filter((ref) => lookup(ref) === undefined);

    expect(refs.length).toBeGreaterThan(0);
    expect(dangling).toEqual([]);
  });

  it("resolves every {path.to.token} reference in the prose to a defined token", () => {
    const dangling = proseReferences(designBody).filter((ref) => lookup(ref) === undefined);

    expect(dangling).toEqual([]);
  });
});
