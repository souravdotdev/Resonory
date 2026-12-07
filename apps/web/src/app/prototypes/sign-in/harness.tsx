"use client";

import { useCallback, useState } from "react";
import { Picker } from "./picker";
import { Quiet } from "./variant-quiet";
import { Echo } from "./variant-echo";
import { Statement } from "./variant-statement";
import { useSignIn } from "./use-sign-in";
import "./prototype.css";

const VARIANTS = [
  { name: "Quiet", Component: Quiet },
  { name: "Echo", Component: Echo },
  { name: "Statement", Component: Statement },
] as const;

const NAMES = VARIANTS.map((v) => v.name);

/**
 * One variant at a time, full size, over the real page ground. The sign-in behaviour lives here once and is
 * handed to whichever variant is showing, so flipping (or replaying) never resets it. Switching is instant.
 */
export function Harness({ initial }: { initial: number }) {
  const [current, setCurrent] = useState(initial);
  const [nonce, setNonce] = useState(0);
  const signIn = useSignIn();

  const select = useCallback((index: number) => {
    setCurrent(index);
    const url = new URL(window.location.href);
    url.searchParams.set("v", String(index + 1));
    window.history.replaceState(null, "", url);
  }, []);
  const replay = useCallback(() => setNonce((n) => n + 1), []);

  const { Component } = VARIANTS[current] ?? VARIANTS[0];

  return (
    // Covers the app shell's nav and 720px column: the screen is judged full bleed, as it will ship.
    <div className="fixed inset-0 z-50 overflow-y-auto bg-canvas">
      <Component key={`${current}-${nonce}`} signIn={signIn} />
      <Picker names={NAMES} current={current} onSelect={select} onReplay={replay} />
    </div>
  );
}
