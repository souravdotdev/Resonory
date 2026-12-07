"use client";

import Image from "next/image";
import {
  Badge,
  Bar,
  Button,
  Count,
  Icon,
  Popover,
  Roll,
  Stage,
  Window,
} from "@/components/stageshow";
import type { Act } from "@/components/stageshow";
import { LogoMark } from "./glyphs";
import "./sign-in-demo.css";

/*
 * The product's promise, shown as a Cue, on the Chrome the waitlist's Save and Cue illustrations draw.
 *
 * Plan. The focal object is a browser window, pinned from the top and left and cropped off its foot. The
 * action is the User's: save a page, a week passes, search for something related. The payoff is the Cue,
 * Resurfacing from outside Resonory (ADR 0002 sends it only the query and the page title), held for 3s.
 *
 * Beats (one loop, about 16s):
 *  1. Save: on an essay, the toolbar button opens the extension popup and Save becomes Saved.
 *  2. Time passes: the window steps back and "2 days later" rolls to "7 days later", so the gap has a cause.
 *  3. Search: the User types a related query in the address bar and the page changes to another article.
 *  4. Cue: a card says they saved this 7 days ago, with the Item's title and type. It holds.
 *  5. Back: the browser's back shortcut returns to the first essay, the loop's seen cause for starting over.
 *
 * Seven real strings: the saved essay's title, Saved, "days later", the query, the second article's title,
 * "You saved this 7 days ago" and "Article". Everything else is filler bars. Decorative: hidden from
 * assistive technology, because the words beside it say what Resonory does.
 */

type S = {
  page: 1 | 2;
  popup: boolean;
  saved: boolean;
  time: boolean;
  days: number;
  typing: boolean;
  query: string;
  cue: boolean;
};

const initial: S = {
  page: 1,
  popup: false,
  saved: false,
  time: false,
  days: 2,
  typing: false,
  query: "",
  cue: false,
};

// The poster is the frame reduced-motion users and thumbnails see: the Cue, held.
const poster: S = { ...initial, page: 2, saved: true, cue: true };

const SAVED_TITLE = "Why we forget almost everything we read";
const NEXT_TITLE = "How spaced repetition works";
const QUERY = "how to remember what I read";

async function script(a: Act<S>) {
  await a.wait(1300);

  // 1. Save from the extension.
  await a.move("ext");
  await a.wait(250);
  await a.click();
  await a.set({ popup: true });
  await a.wait(1000);
  await a.move({ at: "save", x: 0.88, y: 0.6 });
  await a.click();
  await a.set({ saved: true });
  await a.wait(1100);
  await a.set({ popup: false });
  await a.move("rest");
  await a.wait(500);

  // 2. Time passes, with a seen cause.
  a.mark("time");
  await a.set({ time: true });
  await a.wait(900);
  await a.set({ days: 7 });
  await a.wait(1500);
  await a.set({ time: false });
  await a.wait(600);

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

  // 5. Back to the first essay: the cause that starts the loop over.
  await a.set({ cue: false });
  await a.wait(700);
  await a.key("cmd+[");
  await a.set({ page: 1, query: "", saved: false, days: 2 });
  await a.wait(1100);
}

export function SignInDemo() {
  return (
    <div
      aria-hidden="true"
      className="sign-in-demo mx-auto w-full max-w-[358px] lg:mx-0 lg:max-w-[520px]"
    >
      <Stage<S>
        width={520}
        height={440}
        compact={{ below: 480, width: 358, height: 340 }}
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
              className="si-win"
              nav
              lights="color"
              urlShape="pill"
              receded={s.time}
              tabs={[
                <Roll key="t" variant="fade">
                  {s.page === 1 ? SAVED_TITLE : NEXT_TITLE}
                </Roll>,
                <Bar key="other" w={44} h={6} r={3} tone={2} />,
              ]}
              url={
                <span className="si-addr" data-target="addr" data-cursor="ibeam">
                  {/* Two layers in one cell that crossfade, so the field never swaps in a single frame. */}
                  <span className="si-addr__layer" data-on={!s.typing || undefined}>
                    <Icon name="lock" size={12} />
                    <Bar w={108} h={6} r={3} tone={3} />
                  </span>
                  <span className="si-addr__layer" data-on={s.typing || undefined}>
                    <Icon name="search" size={12} />
                    <span className="si-addr__text">{s.query}</span>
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
                      <Bar w={52} h={6} r={3} tone={2} />
                      <span className="si-headline">{SAVED_TITLE}</span>
                      <Bar w={92} h={6} r={3} tone={1} />
                    </span>
                  </header>
                  <Lines widths={[100, 94, 98, 62]} />
                  <Lines widths={[96, 100, 88]} />
                  <Bar w={128} h={9} r={4} tone={3} />
                  <Lines widths={[100, 92, 96, 66]} />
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
                  <span className="si-headline si-headline--wide">{NEXT_TITLE}</span>
                  <Lines widths={[100, 92, 97, 58]} />
                  <Bar w={140} h={9} r={4} tone={3} />
                  <Lines widths={[96, 100, 90, 70]} />
                </article>
              </div>
            </Window>

            {/* The extension's popup hangs from its toolbar button. */}
            <Popover show={s.popup} origin="top right" className="si-popup">
              <span className="si-popup__notch" />
              <LogoMark className="si-popup__mark" />
              <span className="si-popup__row">
                <Image
                  className="si-popup__photo"
                  src="/photos/save-laptop-notebook.webp"
                  alt=""
                  width={240}
                  height={160}
                />
                <span className="si-popup__text">
                  <span className="si-popup__title">{SAVED_TITLE}</span>
                  <Bar w={72} h={6} r={3} tone={2} />
                </span>
              </span>
              <Button
                variant={s.saved ? "secondary" : "primary"}
                size="large"
                className="si-save"
                data-target="save"
                icon={
                  s.saved ? (
                    <Icon name="check" size={13} stroke={2.25} className="si-saved-mark" />
                  ) : undefined
                }
              >
                {s.saved ? "Saved" : "Save"}
              </Button>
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

/** Body text as placeholder lines: filler is the product's, the subject is the words. */
function Lines({ widths }: { widths: number[] }) {
  return (
    <span className="si-lines">
      {widths.map((w, i) => (
        <Bar key={i} w={`${w}%`} h={7} r={3.5} tone={2} />
      ))}
    </span>
  );
}
