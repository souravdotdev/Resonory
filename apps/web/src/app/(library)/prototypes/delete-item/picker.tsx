"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import "./prototype.css";

export interface PickerVariant {
  name: string;
  render: () => ReactNode;
}

function readRequested(count: number): number {
  const requested = parseInt(new URLSearchParams(window.location.search).get("v") ?? "", 10);
  return requested >= 1 && requested <= count ? requested - 1 : 0;
}

/**
 * The prototype skill's picker (PICKER.md): a floating pill, number keys 1-N and arrows to switch, R to
 * replay, `?v=` to persist. Renders one variant at a time, full size; switching re-mounts it (a keyed
 * remount) and is instant. The markup and class names are the spec's; only the syntax is React.
 */
export function Picker({ variants }: { variants: PickerVariant[] }) {
  const [current, setCurrent] = useState(() =>
    typeof window === "undefined" ? 0 : readRequested(variants.length),
  );
  const [nonce, setNonce] = useState(0);
  const [ready, setReady] = useState(false);
  const picker = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  const setActive = useCallback(
    (i: number) => {
      if (i < 0 || i >= variants.length) return;
      setCurrent(i);
      setNonce((n) => n + 1);
      const url = new URL(window.location.href);
      url.searchParams.set("v", String(i + 1));
      window.history.replaceState(null, "", url);
    },
    [variants.length],
  );

  const moveHighlight = useCallback(() => {
    const el = items.current[current];
    const bar = highlight.current;
    if (!el || !bar) return;
    bar.style.width = `${el.offsetWidth}px`;
    bar.style.transform = `translateX(${el.offsetLeft}px)`;
  }, [current]);

  useLayoutEffect(moveHighlight, [moveHighlight]);

  useEffect(() => {
    window.addEventListener("resize", moveHighlight);
    return () => window.removeEventListener("resize", moveHighlight);
  }, [moveHighlight]);

  // Enable the slide only after first paint, so load doesn't animate.
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // A modal is open: its own keys win, and the page behind it is not being flipped.
      if (document.querySelector("[role=alertdialog], [role=menu]")) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= variants.length) setActive(num - 1);
      else if (e.key === "ArrowRight") setActive((current + 1) % variants.length);
      else if (e.key === "ArrowLeft") setActive((current - 1 + variants.length) % variants.length);
      else if (e.key === "r" || e.key === "R") setNonce((n) => n + 1);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [current, setActive, variants.length]);

  return (
    <>
      <div key={`${current}:${nonce}`}>{variants[current]?.render()}</div>
      <nav
        ref={picker}
        className="proto-picker"
        aria-label="Prototype variants"
        data-ready={ready ? "" : undefined}
      >
        <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
        {variants.map((variant, i) => (
          <button
            key={variant.name}
            ref={(el) => {
              items.current[i] = el;
            }}
            className="proto-picker-item"
            data-active={i === current ? "" : undefined}
            aria-current={i === current ? "true" : undefined}
            onClick={() => setActive(i)}
          >
            {variant.name}
          </button>
        ))}
        <span className="proto-picker-divider" aria-hidden="true" />
        <button
          className="proto-picker-item proto-picker-replay"
          aria-label="Replay animation (R)"
          onClick={() => setNonce((n) => n + 1)}
        >
          ↻
        </button>
      </nav>
    </>
  );
}
