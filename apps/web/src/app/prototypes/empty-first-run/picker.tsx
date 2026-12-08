"use client";

import { useLayoutEffect, useRef, useState } from "react";
import "./picker.css";

/**
 * The prototype skill's picker (PICKER.md), verbatim in markup and styles: harness chrome, not a
 * contestant. Key handling lives in the harness; this only draws the pill and slides its highlight.
 */
export function Picker({
  names,
  current,
  onSelect,
  onReplay,
}: {
  names: string[];
  current: number;
  onSelect: (index: number) => void;
  onReplay: () => void;
}) {
  const highlight = useRef<HTMLSpanElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    function move() {
      const el = items.current[current];
      const bar = highlight.current;
      if (!el || !bar) return;
      bar.style.width = `${el.offsetWidth}px`;
      bar.style.transform = `translateX(${el.offsetLeft}px)`;
    }
    move();
    window.addEventListener("resize", move);
    return () => window.removeEventListener("resize", move);
  }, [current, names]);

  // Enable the slide only after first paint, so load doesn't animate.
  useLayoutEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <nav
      className="proto-picker"
      aria-label="Prototype variants"
      data-ready={ready ? "" : undefined}
    >
      <span className="proto-picker-highlight" ref={highlight} aria-hidden="true" />
      {names.map((name, i) => (
        <button
          key={name}
          type="button"
          ref={(el) => {
            items.current[i] = el;
          }}
          className="proto-picker-item"
          data-active={i === current ? "" : undefined}
          aria-current={i === current ? "true" : undefined}
          onClick={() => onSelect(i)}
        >
          {name}
        </button>
      ))}
      <span className="proto-picker-divider" aria-hidden="true" />
      <button
        type="button"
        className="proto-picker-item proto-picker-replay"
        aria-label="Replay animation (R)"
        onClick={onReplay}
      >
        ↻
      </button>
    </nav>
  );
}
