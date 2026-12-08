"use client";

import { useState } from "react";
import { Button } from "@resonory/ui/button";
import { Card } from "@resonory/ui/card";
import { LogoMark } from "../../sign-in/glyphs";
import { useExtensionAction, type VariantProps } from "./library-view";
import "./variant-first-steps.css";

/*
 * First steps. Axis: teaching model, the guiding end: three numbered steps the User moves through, one
 * lit at a time. Left-aligned inside one Card. Step 1 is the action; "I've added it" is a local mark (the
 * web app can't see the extension), which brings step 2 forward; step 3 is the Library itself, waiting,
 * and it is replaced by the Items the moment the first one exists. Motion: state only, colour and a
 * dot, 300ms on the spring; a waiting dot breathes at 900ms (still under reduced motion).
 */
export function FirstSteps({ quiet, installUrl }: VariantProps) {
  const { open, notice } = useExtensionAction(installUrl);
  const [added, setAdded] = useState(false);

  if (quiet) {
    return (
      <Card className="mx-auto flex max-w-[560px] flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4">
        <div>
          <h1 className="text-[17px] leading-6 font-[550] text-text-heading">Nothing here.</h1>
          <p className="text-[14px] leading-5 text-text-secondary">
            Items you save with the Chrome extension will show up here.
          </p>
        </div>
        <Button variant="quiet" onClick={open}>
          Get the extension
        </Button>
        {notice ? (
          <p role="status" className="basis-full text-[13px] leading-5 text-text-muted">
            {notice}
          </p>
        ) : null}
      </Card>
    );
  }

  return (
    <section className="mx-auto flex max-w-[560px] flex-col gap-6 pt-2 sm:pt-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-[34px] font-[525] text-text-heading sm:text-[32px] sm:leading-[38px]">
          Start your Library
        </h1>
        <p className="text-[15px] leading-6 text-text-secondary">
          Items are saved with the Resonory extension for Chrome. It takes two steps, and then
          they&rsquo;re here.
        </p>
      </div>

      <Card className="p-0">
        <ol className="fs-steps m-0 list-none p-0">
          <li className="fs-step" data-state={added ? "done" : "active"}>
            <span className="fs-num" aria-hidden="true">
              1
            </span>
            <div className="fs-body">
              <h2 className="fs-title">Add the extension</h2>
              <p className="fs-text">Resonory for Chrome saves the page you&rsquo;re looking at.</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button variant="secondary" onClick={open}>
                  Add to Chrome
                </Button>
                {added ? (
                  <Button variant="quiet" onClick={() => setAdded(false)}>
                    Not yet
                  </Button>
                ) : (
                  <Button variant="quiet" onClick={() => setAdded(true)}>
                    I&rsquo;ve added it
                  </Button>
                )}
              </div>
              {notice ? (
                <p role="status" className="mt-3 text-[13px] leading-5 text-text-muted">
                  {notice}
                </p>
              ) : null}
            </div>
          </li>

          <li className="fs-step" data-state={added ? "active" : "next"}>
            <span className="fs-num" aria-hidden="true">
              2
            </span>
            <div className="fs-body">
              <h2 className="fs-title">Press its button on a page you want to keep</h2>
              <p className="fs-text">
                Open any page, then press the Resonory button{" "}
                <span className="fs-chip" aria-hidden="true">
                  <LogoMark className="size-3.5" />
                </span>
                in Chrome&rsquo;s toolbar.
              </p>
            </div>
          </li>

          <li className="fs-step" data-state="next">
            <span className="fs-num" aria-hidden="true">
              3
            </span>
            <div className="fs-body">
              <h2 className="fs-title">It&rsquo;s here</h2>
              <p className="fs-text">
                <span className="fs-wait">
                  <i className="fs-dot" aria-hidden="true" />
                  Waiting for your first Item
                </span>
              </p>
            </div>
          </li>
        </ol>
      </Card>

      <p className="max-w-[44ch] text-[13px] leading-5 text-text-muted">
        After that, Resonory brings back the ones you forgot, at the moment they&rsquo;re useful.
      </p>
    </section>
  );
}
