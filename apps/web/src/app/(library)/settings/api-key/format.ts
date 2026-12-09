/** "March 5 2026": the exact day with the year, as DESIGN.md writes a saved date. */
export function formatDay(iso: string): string {
  return new Date(iso)
    .toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    .replace(",", "");
}

/** "42 minutes ago", or "Not used yet": whether the extension has connected. */
export function formatLastUsed(iso: string | null): string {
  if (!iso) return "Not used yet";
  const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "always" });
  if (minutes < 60) return rtf.format(-minutes, "minute");
  if (minutes < 60 * 24) return rtf.format(-Math.round(minutes / 60), "hour");
  return rtf.format(-Math.round(minutes / (60 * 24)), "day");
}
