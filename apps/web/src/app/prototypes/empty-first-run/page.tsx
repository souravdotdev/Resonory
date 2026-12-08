import type { Metadata } from "next";
import { FORCED, type Forced } from "./library-view";
import { Harness } from "./harness";

export const metadata: Metadata = { title: "Prototype: empty first-run Library" };

type Params = { v?: string; s?: string; installUrl?: string };

// Prototype for #277. An isolated route: nothing in production imports from this folder.
export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const { v, s, installUrl } = await searchParams;
  const state: Forced = FORCED.find((f) => f.id === s)?.id ?? "first-run";
  // Only an https address can stand in for the (not yet existing) Chrome Web Store address.
  const override = installUrl?.startsWith("https://") ? installUrl : null;

  return <Harness initialVariant={Number(v)} initialState={state} installUrl={override} />;
}
