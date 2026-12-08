"use client";

import { Button } from "@resonory/ui/button";
import { useExtensionAction, type VariantProps } from "./library-view";
import "./variant-install-first.css";

/*
 * Install first. Axis: layout and teaching model, the plainest end: tell, don't show. The one centred
 * 400px column DESIGN.md's Empty state specifies, with the action as the page's only object. No picture.
 * Motion: the four parts rise 12px one after another on arrival (600ms, spring); nothing after that.
 */
export function InstallFirst({ quiet, installUrl }: VariantProps) {
  const { open, notice } = useExtensionAction(installUrl);

  if (quiet) {
    // A User who had Items and deleted them all knows how saving works: one line, a low-weight action.
    return (
      <section className="mx-auto flex max-w-[400px] flex-col items-center gap-3 pt-12 text-center sm:pt-24">
        <h1 className="text-[32px] leading-[38px] font-[525] text-text-heading">Nothing here.</h1>
        <p className="text-[15px] leading-6 text-text-secondary">
          Items you save with the Chrome extension will show up here.
        </p>
        <Button variant="quiet" className="mt-3" onClick={open}>
          Get the extension
        </Button>
        {notice ? (
          <p role="status" className="text-[13px] leading-5 text-text-muted">
            {notice}
          </p>
        ) : null}
      </section>
    );
  }

  return (
    <section className="mx-auto flex max-w-[400px] flex-col items-center pt-12 text-center sm:pt-24">
      <h1 className="ifr-rise text-[32px] leading-[38px] font-[525] text-text-heading">
        Nothing saved yet.
      </h1>
      <p
        className="ifr-rise mt-3 text-[15px] leading-6 text-text-secondary"
        style={{ "--i": 1 } as React.CSSProperties}
      >
        Items are saved with the Resonory extension for Chrome. Add it, then press its button on any
        page you want to keep.
      </p>
      <div className="ifr-rise mt-6" style={{ "--i": 2 } as React.CSSProperties}>
        <Button variant="secondary" onClick={open}>
          Add to Chrome
        </Button>
      </div>
      {notice ? (
        <p role="status" className="mt-3 text-[13px] leading-5 text-text-muted">
          {notice}
        </p>
      ) : null}
      <p
        className="ifr-rise mt-10 max-w-[34ch] text-[13px] leading-5 text-text-muted"
        style={{ "--i": 3 } as React.CSSProperties}
      >
        Later, Resonory brings back the ones you forgot, at the moment they&rsquo;re useful.
      </p>
    </section>
  );
}
