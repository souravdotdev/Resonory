"use client";

import { useCallback, useEffect, useState, type ComponentType } from "react";
import type { MeResponse } from "@resonory/shared/schemas/auth";
import { fetchCurrentUser } from "@/lib/api";
import { AppTopBar } from "../../(library)/app-top-bar";
import { ItemsList } from "./items-list";
import { useLibraryView, type VariantProps } from "./library-view";
import { FORCED, type Forced } from "./states";
import { Picker } from "./picker";
import { InstallFirst } from "./variant-install-first";
import { ShowItBack } from "./variant-show-it-back";
import { FirstSteps } from "./variant-first-steps";

const VARIANTS: { name: string; Component: ComponentType<VariantProps> }[] = [
  { name: "Install first", Component: InstallFirst },
  { name: "Show it back", Component: ShowItBack },
  { name: "First steps", Component: FirstSteps },
];

const DEMO_USER: MeResponse = {
  id: "demo",
  displayName: "Demo User",
  email: "demo@example.com",
  avatarUrl: null,
  createdAt: "2026-04-01T00:00:00.000Z",
};

function clampIndex(n: number, length: number): number {
  return Number.isInteger(n) && n >= 1 && n <= length ? n - 1 : 0;
}

/**
 * The prototype harness for #277: one variant at a time, full size, inside the signed-in shell's look
 * (a real top bar, the canvas, the Library's 1440px column). Variant: keys 1-3, arrows, or the picker.
 * State: key S or the strip at the top. R replays. `?v=2&s=emptied&installUrl=https://...` in the address.
 */
export function Harness({
  initialVariant,
  initialState,
  installUrl,
}: {
  initialVariant: number;
  initialState: Forced;
  installUrl: string | null;
}) {
  const [variant, setVariant] = useState(clampIndex(initialVariant, VARIANTS.length));
  const [state, setState] = useState<Forced>(initialState);
  const [replay, setReplay] = useState(0);
  const [user, setUser] = useState<MeResponse>(DEMO_USER);

  // The real signed-in User, when there is a Session; otherwise a demo User so the shell still reads true.
  useEffect(() => {
    fetchCurrentUser().then(
      (me) => {
        if (me) setUser(me);
      },
      () => {},
    );
  }, []);

  const select = useCallback((index: number) => {
    setVariant(index);
    const url = new URL(window.location.href);
    url.searchParams.set("v", String(index + 1));
    window.history.replaceState(null, "", url);
  }, []);

  const pickState = useCallback((next: Forced) => {
    setState(next);
    const url = new URL(window.location.href);
    url.searchParams.set("s", next);
    window.history.replaceState(null, "", url);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= VARIANTS.length) select(num - 1);
      else if (e.key === "ArrowRight") select((variant + 1) % VARIANTS.length);
      else if (e.key === "ArrowLeft") select((variant - 1 + VARIANTS.length) % VARIANTS.length);
      else if (e.key === "r" || e.key === "R") setReplay((n) => n + 1);
      else if (e.key === "s" || e.key === "S") {
        const i = FORCED.findIndex((f) => f.id === state);
        pickState(FORCED[(i + 1) % FORCED.length]?.id ?? "live");
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [variant, state, select, pickState]);

  const view = useLibraryView(state);
  const Component = (VARIANTS[variant] ?? VARIANTS[0])?.Component ?? InstallFirst;

  return (
    <>
      {/* Harness chrome: the state strip. Not part of any variant. */}
      <div
        role="group"
        aria-label="Library state"
        className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-hairline bg-surface-soft px-4 py-2 text-[12px] text-text-secondary sm:px-6"
      >
        <span>State (S)</span>
        {FORCED.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={state === f.id}
            onClick={() => pickState(f.id)}
            className="rounded-full border border-control-border px-2.5 py-1 text-text-body outline-offset-2 outline-text-heading focus-visible:outline-2 focus-visible:outline-solid aria-pressed:border-text-heading aria-pressed:text-text-heading"
          >
            {f.label}
          </button>
        ))}
        <span className="text-text-muted">
          {view.kind === "failed"
            ? view.needsSession
              ? "Live API: no Session, sign in at /sign-in first"
              : "Live API: couldn't load"
            : state === "live"
              ? "Live API: an empty list reads as first-run"
              : "Fixed state"}
        </span>
      </div>

      <AppTopBar user={user} />

      <main className="mx-auto max-w-[1440px] px-4 pt-8 pb-28 sm:px-6">
        {view.kind === "items" ? (
          <ItemsList items={view.items} />
        ) : view.kind === "failed" ? (
          <p role="alert" className="mx-auto max-w-[400px] text-[15px] leading-6 text-text-body">
            We couldn&apos;t load your Library just now. Try again in a moment.
          </p>
        ) : view.kind === "loading" ? null : (
          <Component
            key={`${variant}-${replay}-${view.kind}`}
            quiet={view.kind === "emptied"}
            installUrl={installUrl}
          />
        )}
      </main>

      <Picker
        names={VARIANTS.map((v) => v.name)}
        current={variant}
        onSelect={select}
        onReplay={() => setReplay((n) => n + 1)}
      />
    </>
  );
}
