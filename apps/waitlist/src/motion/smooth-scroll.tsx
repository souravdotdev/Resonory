"use client";

import "lenis/dist/lenis.css";
import { ReactLenis } from "lenis/react";
import { useReducedMotion } from "./reduced-motion";

/**
 * Lenis on the window's own scroll, for every page of the site: a wheel or
 * trackpad scroll eases to rest instead of stepping. Lenis's per-frame
 * approach (`lerp`) starts quick and settles slowly, the same feel as
 * DESIGN.md's spring. Touch keeps the device's native scroll, and under
 * `prefers-reduced-motion: reduce` Lenis is not mounted at all, so the page
 * scrolls natively.
 */
export function SmoothScroll() {
  const reducedMotion = useReducedMotion();
  if (reducedMotion) return null;
  return <ReactLenis root options={{ lerp: 0.1, autoRaf: true }} />;
}
