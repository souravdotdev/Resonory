import type { Metadata } from "next";
import { Harness } from "./harness";

// Prototype surface for issue #275: nothing in production imports from this folder.
export const metadata: Metadata = { title: "Sign in prototypes", robots: { index: false } };

export default async function SignInPrototypePage({
  searchParams,
}: {
  searchParams: Promise<{ v?: string }>;
}) {
  const { v } = await searchParams;
  const requested = Number.parseInt(v ?? "", 10);
  // 1-based in the URL, as the picker spec says; anything out of range falls back to the first variant.
  const initial = requested >= 1 && requested <= 3 ? requested - 1 : 0;
  return <Harness initial={initial} />;
}
