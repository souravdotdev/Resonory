"use client";

import type { ReactNode } from "react";
import {
  Badge,
  Bar,
  Button,
  Collapse,
  Field,
  Icon,
  Popover,
  Spinner,
  Stage,
  States,
  Text,
  Window,
} from "@/components/stageshow";
import type { Act } from "@/components/stageshow";
import { LogoMark } from "./glyphs";
import "./sign-in-demo.css";

/*
 * A miniature of Resonory, drawn in its own dark look, that plays what it does while you sign in.
 *
 * Beats (one loop, about 15s):
 *  1. A page is saved from the extension popup: the toolbar button, the popup, Save becomes Saved.
 *  2. Its Item card opens at the top of the Library as Processing, then turns Ready with a type badge and Tags.
 *  3. Later the User searches. A Cue says they saved something like this, and the forgotten Item lifts
 *     (colour, a small lift and a dot, never an outline or a glow): Resurfacing, the payoff, which holds.
 *  4. What the story added leaves in one quick reverse stagger and the loop starts again.
 *
 * Real words (seven): the page's title, "Article", the Tag, "Save", the Cue's line, the forgotten Item's
 * title and the search the Tag answers. Everything else is filler bars. Decorative: hidden from assistive
 * technology, because the words beside it say what Resonory does.
 */

type S = {
  popup: boolean;
  saved: boolean;
  card: boolean;
  ready: boolean;
  focus: boolean;
  query: string;
  cue: boolean;
  lit: boolean;
};

const initial: S = {
  popup: false,
  saved: false,
  card: false,
  ready: false,
  focus: false,
  query: "",
  cue: false,
  lit: false,
};

// The poster is the frame reduced-motion users and thumbnails see: the payoff, already landed.
const poster: S = {
  popup: false,
  saved: true,
  card: true,
  ready: true,
  focus: false,
  query: "onboarding",
  cue: true,
  lit: true,
};

const SAVED_TITLE = "A field guide to onboarding";
const FORGOTTEN_TITLE = "Why small teams ship slower as they grow";
const TAG = "onboarding";

async function script(a: Act<S>) {
  await a.wait(1400);

  // 1. Save from the extension popup.
  await a.move("ext");
  await a.wait(250);
  await a.click();
  await a.set({ popup: true });
  await a.wait(1100);
  // Aim inside the button but off its word.
  await a.move({ at: "save", x: 0.88, y: 0.6 });
  await a.click();
  await a.set({ saved: true });
  await a.wait(1000);
  await a.set({ popup: false });
  await a.wait(450);

  // 2. The Item card arrives Processing, then Ready.
  a.mark("card");
  await a.set({ card: true });
  await a.move("rest");
  await a.wait(1700);
  a.mark("ready");
  await a.set({ ready: true });
  await a.wait(1700);

  // 3. Later, a search brings a forgotten Item back.
  await a.click("search");
  await a.set({ focus: true });
  await a.wait(300);
  await a.type("query", TAG);
  await a.wait(500);
  a.mark("cue");
  await a.set({ cue: true });
  await a.wait(500);
  await a.set({ lit: true });
  await a.move("rest");
  await a.wait(3000);

  // 4. What the loop added leaves, last arrival first.
  await a.set({ cue: false });
  await a.wait(80);
  await a.set({ lit: false });
  await a.wait(80);
  await a.set({ query: "", focus: false });
  await a.wait(80);
  await a.set({ card: false });
  await a.wait(800);
  await a.snap({ saved: false, ready: false });
  await a.wait(300);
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
        palette="mono"
        initial={initial}
        poster={poster}
        script={script}
        cursor={{ at: "rest", style: "arrow", idle: 2500 }}
        className="si"
      >
        {(s, _rect, layout) => (
          <>
            <Window
              url="app.resonory.com"
              urlShape="pill"
              className="si-win"
              toolbar={
                <span className="si-ext" data-target="ext">
                  <LogoMark className="si-ext__mark" />
                </span>
              }
            >
              <div className="si-page">
                <header className="si-top">
                  <LogoMark className="si-logo" />
                  <Field
                    className="si-search"
                    value={s.query}
                    focused={s.focus}
                    leading={<Icon name="search" size={14} />}
                    box={{ "data-target": "search" }}
                  />
                  {layout === "wide" ? (
                    <Bar className="si-account" w={24} h={24} r={12} tone={3} />
                  ) : null}
                </header>

                {/* The compact crop drops the tag filters: the story is in the list. */}
                {layout === "wide" ? (
                  <div className="si-chips">
                    {[44, 60, 38, 52].map((w, i) => (
                      <Bar key={i} w={w} h={22} r={11} tone={i === 0 ? 3 : 1} />
                    ))}
                  </div>
                ) : null}

                <div className="si-list">
                  <Collapse open={s.card} reveal="drop">
                    <ItemCard
                      className="si-new"
                      title={
                        <States
                          value={s.ready ? "ready" : "processing"}
                          align="start"
                          states={{
                            processing: <Bar w={150} h={9} r={4} tone={3} />,
                            ready: <span className="si-title">{SAVED_TITLE}</span>,
                          }}
                        />
                      }
                      meta={
                        <States
                          value={s.ready ? "ready" : "processing"}
                          align="start"
                          states={{
                            processing: (
                              <span className="si-meta si-meta--wait">
                                <Spinner size={12} />
                                <Bar w={52} h={7} r={3.5} tone={2} />
                              </span>
                            ),
                            ready: (
                              <span className="si-meta">
                                <Badge className="si-badge">Article</Badge>
                                <span className="si-tag">{TAG}</span>
                                <Bar w={36} h={20} r={10} tone={1} />
                              </span>
                            ),
                          }}
                        />
                      }
                    />
                  </Collapse>

                  <ItemCard
                    lit={s.lit}
                    data-target="forgotten"
                    title={<span className="si-title">{FORGOTTEN_TITLE}</span>}
                    meta={
                      <span className="si-meta">
                        <Bar w={40} h={20} r={6} tone={1} />
                        <Bar w={56} h={20} r={10} tone={1} />
                      </span>
                    }
                  />
                  {[
                    { title: 168, meta: 96 },
                    { title: 132, meta: 120 },
                  ].map((w, i) => (
                    <ItemCard
                      key={i}
                      title={<Bar w={w.title} h={9} r={4} tone={2} />}
                      meta={
                        <span className="si-meta">
                          <Bar w={w.meta} h={7} r={3.5} tone={1} />
                        </span>
                      }
                    />
                  ))}
                </div>
              </div>
            </Window>

            {/* Where the cursor waits between beats: empty surface beside the tag filters. */}
            <span data-target="rest" className="si-rest" />

            {/* The extension's popup hangs from its toolbar button. */}
            <Popover show={s.popup} origin="top right" className="si-popup">
              <div className="si-popup__row">
                <Bar className="si-popup__tile" w={36} h={36} r={8} tone={2} />
                <span className="si-popup__text">
                  <span className="si-popup__title">{SAVED_TITLE}</span>
                  <Bar w={88} h={7} r={3.5} tone={2} />
                </span>
              </div>
              <Button
                variant="primary"
                size="large"
                className="si-save"
                data-target="save"
                icon={s.saved ? <Icon name="check" size={14} stroke={2} /> : undefined}
              >
                {s.saved ? "Saved" : "Save"}
              </Button>
            </Popover>

            {/* A Cue: the forgotten Item, brought back while the User searches. */}
            <Popover
              show={s.cue}
              origin="top right"
              className={`si-cue${layout === "compact" ? " si-cue--compact" : ""}`}
            >
              <span className="si-cue__tile">
                <LogoMark className="si-cue__mark" />
              </span>
              <span className="si-cue__text">
                <span className="si-cue__head">You saved something like this</span>
                <Text className="si-cue__title" wrap={layout !== "compact"}>
                  {FORGOTTEN_TITLE}
                </Text>
              </span>
            </Popover>
          </>
        )}
      </Stage>
    </div>
  );
}

/** An Item card in the Library: a thumbnail tile, a title line and a meta line. */
function ItemCard({
  title,
  meta,
  lit,
  className,
  ...rest
}: {
  title: ReactNode;
  meta: ReactNode;
  lit?: boolean;
  className?: string;
} & Record<`data-${string}`, unknown>) {
  return (
    <div
      {...rest}
      className={`si-card${className ? ` ${className}` : ""}`}
      data-lit={lit || undefined}
    >
      <Bar className="si-card__tile" w={40} h={40} r={8} tone={2} />
      <span className="si-card__lines">
        <span className="si-card__title">{title}</span>
        <span className="si-card__meta">{meta}</span>
      </span>
      <i className="si-card__dot" />
    </div>
  );
}
