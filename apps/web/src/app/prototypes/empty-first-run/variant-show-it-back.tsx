"use client";

import Image from "next/image";
import { Button } from "@resonory/ui/button";
import { useExtensionAction, type VariantProps } from "./library-view";
import "./variant-show-it-back.css";

/*
 * Show it back. Axis: teaching model and motion, the showing end. Copy on the left, a small picture of
 * Resurfacing on the right: a pile of saved Items, one of which comes back (colour returns, it lifts, a
 * dot rises). Built from plain CSS and the waitlist's Item card look, not the Stageshow kit, so it is
 * neither the sign-in picture's Cue story nor a second film. It plays once on arrival and holds; reduced
 * motion shows it already lit. A User who deleted everything gets the same pile, unlit and still.
 */

const PILE = [
  {
    title: "A field guide to slow reading",
    meta: "Article · saved in March",
    photo: "/photos/save-laptop-notebook.webp",
    pos: "50% 30%",
  },
  {
    title: "Notes on keeping a commonplace book",
    meta: "Article · saved in January",
    photo: "/photos/library-notes.webp",
    pos: "50% 50%",
    back: true,
  },
  {
    title: "The case for rereading",
    meta: "Article · saved last spring",
    photo: "/photos/save-laptop-notebook.webp",
    pos: "20% 70%",
  },
] as const;

function Pile({ lit }: { lit: boolean }) {
  return (
    <div
      role="img"
      aria-label={
        lit ? "Three saved Items; one of them comes back into view." : "Three saved Items, resting."
      }
      className="sib-pile"
      data-lit={lit || undefined}
    >
      {PILE.map((card, i) => (
        <div
          key={card.title}
          aria-hidden="true"
          className="sib-card"
          data-back={("back" in card && card.back) || undefined}
          style={{ "--i": i } as React.CSSProperties}
        >
          <Image
            src={card.photo}
            alt=""
            width={96}
            height={96}
            className="sib-photo"
            style={{ objectPosition: card.pos }}
          />
          <span className="sib-text">
            <span className="sib-title">{card.title}</span>
            <span className="sib-meta">{card.meta}</span>
          </span>
          <i className="sib-dot" />
        </div>
      ))}
    </div>
  );
}

export function ShowItBack({ quiet, installUrl }: VariantProps) {
  const { open, notice } = useExtensionAction(installUrl);

  return (
    <section className="mx-auto grid max-w-[1100px] grid-cols-1 items-center gap-10 pt-6 sm:pt-12 lg:grid-cols-2 lg:gap-16 lg:pt-20">
      <div className="flex max-w-[460px] flex-col gap-3">
        {quiet ? (
          <>
            <h1 className="text-[32px] leading-[38px] font-[525] text-text-heading">
              Nothing here.
            </h1>
            <p className="text-[15px] leading-6 text-text-secondary">
              Items you save with the Chrome extension will show up here.
            </p>
            <div className="mt-3">
              <Button variant="quiet" className="-ml-3" onClick={open}>
                Get the extension
              </Button>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-[36px] leading-[1.1] font-[525] tracking-[-0.01em] text-text-heading sm:text-[44px]">
              Your Library starts with the extension.
            </h1>
            <p className="text-[17px] leading-7 text-text-body">
              Items are saved with the Resonory extension for Chrome. Press its button on a page and
              it lands here.
            </p>
            <div className="mt-3">
              <Button variant="secondary" onClick={open}>
                Add to Chrome
              </Button>
            </div>
          </>
        )}
        {notice ? (
          <p role="status" className="text-[13px] leading-5 text-text-muted">
            {notice}
          </p>
        ) : null}
        {quiet ? null : (
          <p className="mt-5 max-w-[38ch] text-[13px] leading-5 text-text-muted">
            Then, days later, the ones you forgot come back when they&rsquo;re useful, without you
            searching.
          </p>
        )}
      </div>

      <Pile lit={!quiet} />
    </section>
  );
}
