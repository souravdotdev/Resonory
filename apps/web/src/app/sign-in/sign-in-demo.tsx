"use client";

import Image from "next/image";
import { Badge, Bar, Count, Icon, Popover, Stage, Window } from "@/components/stageshow";
import type { Act } from "@/components/stageshow";
import { LogoMark } from "@/components/logo-mark";
import "./sign-in-demo.css";

/*
 * The product's promise, shown as a Cue, in the browser the waitlist's Save and Cue illustrations draw.
 *
 * Plan. The focal object is a browser window pinned a small gutter from the top and sides and cropped hard
 * off its foot, so it fills the pane the way the waitlist's cards fill theirs. The action is the User's:
 * save a page, a week passes, search for something related. The payoff is the Cue, Resurfacing from
 * outside Resonory (ADR 0002 sends it only the query and the page title), overlapping the page and held
 * for 3.5s. Real words are on the two articles (a headline, a line under it, two paragraphs, then filler
 * that fades at the crop), the popup, the query and the Cue; the rest is bars.
 *
 * Beats (one loop, about 17s):
 *  1. Save: the cursor presses the toolbar button and the popup opens on "Resonory / Saved", as the
 *     waitlist's does.
 *  2. Time passes: the window steps back and "2 days later" rolls to "7 days later". While that card
 *     covers it, the page clears, so the browser that comes forward is empty: a blank tab, no page and
 *     no address, the way it is a week on.
 *  3. Search: the User types a related query in the empty address bar and a different article opens.
 *  4. Cue: a card says they saved this 7 days ago, with the Item's photo, title and type. It holds.
 *  5. Close: the close-window shortcut shows its keys, the window drops out of the crop, and while it is
 *     out of sight it is reset; it rises again on the saved essay, where the loop begins.
 *
 * Decorative: hidden from assistive technology, because the words beside it say what Resonory does.
 */

type S = {
  /** 0 is an empty browser: a blank tab, no page, no address. */
  page: 0 | 1 | 2;
  /** The window dropped out of the crop (and brought back on the essay) to start the loop over. */
  away: boolean;
  popup: boolean;
  time: boolean;
  days: number;
  typing: boolean;
  query: string;
  cue: boolean;
};

const initial: S = {
  page: 1,
  away: false,
  popup: false,
  time: false,
  days: 2,
  typing: false,
  query: "",
  cue: false,
};

// The poster is the frame reduced-motion users and thumbnails see: the Cue, held.
const poster: S = { ...initial, page: 2, cue: true };

const SAVED_TITLE = "Why we forget almost everything we read";
const NEXT_TITLE = "How spaced repetition works";
const QUERY = "how to remember what I read";

async function script(a: Act<S>) {
  await a.wait(1300);

  // 1. Save from the extension: the popup opens already settled on Saved.
  await a.move("ext");
  await a.wait(250);
  await a.click();
  await a.set({ popup: true });
  await a.wait(1900);
  await a.set({ popup: false });
  await a.move("rest");
  await a.wait(500);

  // 2. Time passes, with a seen cause.
  a.mark("time");
  await a.set({ time: true });
  await a.wait(900);
  await a.set({ days: 7 });
  await a.wait(1100);
  // A week on, and under the card that says so, the browser has been emptied.
  await a.set({ page: 0 });
  await a.wait(700);
  await a.set({ time: false });
  await a.wait(1100);

  // 3. Search for something related.
  await a.move("addr");
  await a.click();
  await a.set({ typing: true });
  await a.wait(250);
  await a.type("query", QUERY);
  await a.wait(450);
  await a.key("enter");
  await a.set({ typing: false, page: 2 });
  await a.move("rest");
  await a.wait(900);

  // 4. The Cue, held.
  a.mark("cue");
  await a.set({ cue: true });
  await a.wait(3600);

  // 5. Close the window; it drops out of the crop and comes back on the saved essay.
  await a.set({ cue: false });
  await a.wait(700);
  await a.key("cmd+w");
  await a.set({ away: true });
  await a.wait(900);
  await a.snap({ page: 1, query: "", days: 2 });
  await a.wait(200);
  await a.set({ away: false });
  await a.wait(1100);
}

export function SignInDemo() {
  return (
    <div
      aria-hidden="true"
      className="sign-in-demo mx-auto w-full max-w-[358px] lg:mx-0 lg:max-w-[600px]"
    >
      <Stage<S>
        width={460}
        height={380}
        compact={{ below: 480, width: 358, height: 340 }}
        fill
        theme="dark"
        initial={initial}
        poster={poster}
        script={script}
        cursor={{ at: "rest", style: "arrow", idle: 2500 }}
        className="si"
      >
        {(s) => (
          <>
            <Window
              className={`si-win${s.away ? " si-win--away" : ""}${s.page === 0 ? " si-win--blank" : ""}`}
              nav
              lights="color"
              urlShape="pill"
              receded={s.time}
              tabs={[
                // The tab's title for each page, crossfading in one cell, so the tab never changes width.
                // An empty browser's tab has no title at all.
                <span key="t" className="si-tab">
                  <span data-on={s.page === 1 || undefined}>{SAVED_TITLE}</span>
                  <span data-on={s.page === 2 || undefined}>{NEXT_TITLE}</span>
                </span>,
              ]}
              url={
                <span className="si-addr" data-target="addr" data-cursor="ibeam">
                  {/* Two layers in one cell that crossfade, so the field never swaps in a single frame. */}
                  <span
                    className="si-addr__layer"
                    data-on={(!s.typing && s.page !== 0) || undefined}
                  >
                    <Icon name="lock" size={12} />
                    <Bar w={108} h={6} r={3} tone={3} />
                  </span>
                  <span className="si-addr__layer" data-on={s.typing || undefined}>
                    <Icon name="search" size={12} />
                    <span className="si-addr__text">
                      <span>{s.query}</span>
                    </span>
                    <i className="si-caret" />
                  </span>
                </span>
              }
              toolbar={
                <span className="si-ext" data-target="ext" data-cursor="pointer">
                  <LogoMark className="si-ext__mark" />
                </span>
              }
            >
              <div className="si-pages">
                {/* The essay the User saves. */}
                <article className="si-page" data-on={s.page === 1 || undefined}>
                  <header className="si-lead">
                    <Image
                      className="si-lead__photo"
                      src="/photos/save-laptop-notebook.webp"
                      alt=""
                      width={240}
                      height={160}
                    />
                    <span className="si-lead__text">
                      <span className="si-kicker">Essay · 14 min read</span>
                      <span className="si-headline">{SAVED_TITLE}</span>
                    </span>
                  </header>
                  <p className="si-body">
                    Most of what we read slips away within days. That isn&rsquo;t a failure of
                    attention: memory keeps what gets used again, and a good article rarely gets a
                    second look.
                  </p>
                  <p className="si-body">
                    The fix is not reading harder. It is meeting an idea again, a little later, at
                    the moment it becomes useful.
                  </p>
                  <Fade />
                </article>

                {/* The article the User reads a week later. */}
                <article className="si-page" data-on={s.page === 2 || undefined}>
                  <Image
                    className="si-banner"
                    src="/photos/library-notes.webp"
                    alt=""
                    width={480}
                    height={320}
                  />
                  <span className="si-kicker">Guide · 6 min read</span>
                  <span className="si-headline si-headline--wide">{NEXT_TITLE}</span>
                  <p className="si-body">
                    Spaced repetition is the habit of revisiting something just as you are about to
                    forget it, so each review sticks for longer than the last.
                  </p>
                  <Fade />
                </article>
              </div>
            </Window>

            {/* The extension's popup, as the waitlist draws it: the mark, "Resonory", and Saved. */}
            <Popover show={s.popup} origin="top right" className="si-popup">
              <span className="si-popup__name">
                <LogoMark className="si-popup__mark" />
                Resonory
              </span>
              <span className="si-popup__state">
                <Icon name="check" size={13} stroke={2.5} />
                Saved
              </span>
            </Popover>

            {/* The time between: a quiet card, so the gap is explained rather than cut. */}
            <Popover show={s.time} origin="center" className="si-time">
              <Icon name="clock" size={14} />
              <span className="si-time__text">
                <Count value={s.days} /> days later
              </span>
            </Popover>

            {/* Where the cursor waits between beats: empty tab strip. */}
            <span data-target="rest" className="si-rest" />

            {/* The Cue: what the User saved, brought back by what they searched for. */}
            <Popover show={s.cue} origin="top right" className="si-cue">
              <Image
                className="si-cue__photo"
                src="/photos/save-laptop-notebook.webp"
                alt=""
                width={240}
                height={160}
              />
              <span className="si-cue__text">
                <span className="si-cue__head">
                  <LogoMark className="si-cue__mark" />
                  You saved this 7 days ago
                </span>
                <span className="si-cue__title">{SAVED_TITLE}</span>
                <Badge className="si-cue__type">Article</Badge>
              </span>
            </Popover>
          </>
        )}
      </Stage>
    </div>
  );
}

/** Where the words give out and the page carries on as filler, fading into the crop. */
function Fade() {
  return (
    <span className="si-fade">
      {[100, 94, 98, 70, 96, 88].map((w, i) => (
        <Bar key={i} w={`${w}%`} h={7} r={3.5} tone={2} />
      ))}
    </span>
  );
}
