"use client";

import { Button } from "@resonory/ui/button";
import { showNotice } from "@/lib/notify";
import { CHROME_WEB_STORE_URL } from "./extension-link";
import "./empty-library.css";

/**
 * The Library's place when it holds no Items (DESIGN.md "Empty state"): one centred 400px column, no
 * picture, with its own side padding (the shell sets none). It says the Library is empty and why (V1 capture is the Chrome extension, ADR 0007) and gives
 * the way to get it. A new User gets the first run, with one line on Resurfacing, its parts rising 12px
 * in turn; a User who had Items and has deleted them all knows how saving works, so gets one line and a
 * low-weight action, still.
 *
 * The action opens the Chrome Web Store listing in a new tab. There is no listing yet, so until
 * `CHROME_WEB_STORE_URL` is set it answers with a plain toast instead, and is never dead.
 */
export function EmptyLibrary({ quiet }: { quiet: boolean }) {
  function getExtension() {
    if (CHROME_WEB_STORE_URL) {
      window.open(CHROME_WEB_STORE_URL, "_blank", "noopener,noreferrer");
    } else {
      showNotice("extension-unlisted", "The Resonory extension isn’t on the Chrome Web Store yet.");
    }
  }

  if (quiet) {
    return (
      <div className="flex flex-1 flex-col px-4 py-8 sm:px-6">
        <section className="m-auto flex w-full max-w-[400px] flex-col items-center gap-3 text-center">
          <h1
            tabIndex={-1}
            className="text-[32px] leading-[38px] font-[525] text-text-heading outline-none"
          >
            Nothing here.
          </h1>
          <p className="text-[15px] leading-6 text-text-secondary">
            Items you save with the Chrome extension will show up here.
          </p>
          <Button variant="quiet" className="mt-3" onClick={getExtension}>
            Get the extension
          </Button>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col px-4 py-8 sm:px-6">
      <section className="m-auto flex w-full max-w-[400px] flex-col items-center text-center">
        <h1 className="el-rise text-[32px] leading-[38px] font-[525] text-text-heading">
          Nothing saved yet.
        </h1>
        <p
          className="el-rise mt-3 text-[15px] leading-6 text-text-secondary"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          Items are saved with the Resonory extension for Chrome. Add it, then press its button on
          any page you want to keep.
        </p>
        <div className="el-rise mt-6" style={{ "--i": 2 } as React.CSSProperties}>
          <Button variant="secondary" onClick={getExtension}>
            Add to Chrome
          </Button>
        </div>
        <p
          className="el-rise mt-10 max-w-[34ch] text-[13px] leading-5 text-text-muted"
          style={{ "--i": 3 } as React.CSSProperties}
        >
          Later, Resonory brings back the ones you forgot, at the moment they&rsquo;re useful.
        </p>
      </section>
    </div>
  );
}
