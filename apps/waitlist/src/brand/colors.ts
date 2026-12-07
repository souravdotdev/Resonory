/**
 * DESIGN.md's colours, for code that can't read the CSS tokens: generated
 * images (OG image, icons), the logo, the Welcome email and inline SVG
 * illustrations. Each key is DESIGN.md's token name in camel case.
 *
 * `packages/ui/src/theme.css`'s `@theme` stays the source for CSS. The two must
 * agree with DESIGN.md, and `colors.test.ts` holds them to it.
 */
export const brandColors = {
  canvas: "#131211",
  surfaceSoft: "#181716",
  surfaceCard: "#1D1C1B",
  surfaceStrong: "#201F1D",
  hairline: "#FFFFFF0F",
  controlBorder: "#F0F0F05C",
  fillHover: "#FFFFFF1F",
  textHeading: "#FCFCFC",
  textBody: "#F0F0F0BD",
  textSecondary: "#9E9E9E",
  textMuted: "#858585",
  textFaint: "#636363",
  accent: "#FCFCFC",
  accentActive: "#DEDEDE",
  accentDisabled: "#FFFFFF0E",
  onAccent: "#201F1D",
  success: "#00C972",
  danger: "#F85149",
} as const;
