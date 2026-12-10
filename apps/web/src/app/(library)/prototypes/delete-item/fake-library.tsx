"use client";

import { useRef, useState } from "react";
import type { ReactNode } from "react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import { ProtoCard } from "./proto-card";
import type { CardSlots } from "./proto-card";
import { SAMPLE_ITEMS } from "./sample-items";

/** What a variant is handed to build its control: which Item, and the way to ask for its deletion. */
export interface DeleteControlContext {
  item: ItemCard;
  /** Opens the confirm dialog. Pass the element that was pressed so focus can return to it. */
  ask: (opener: HTMLElement) => void;
}

const DELETE_MS = 700;

/**
 * The fake Library every variant is judged in: realistic cards, the real DeleteConfirmDialog, and a fake
 * delete that takes a moment and then removes the card. The variant only decides where the control lives.
 */
export function FakeLibrary({ slots }: { slots: (ctx: DeleteControlContext) => CardSlots }) {
  const [items, setItems] = useState(SAMPLE_ITEMS);
  const [pending, setPending] = useState<ItemCard | null>(null);
  const [busy, setBusy] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  function confirm() {
    if (!pending || busy) return;
    const id = pending.id;
    setBusy(true);
    window.setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== id));
      setPending(null);
      setBusy(false);
      // The pressed control is gone with its card: move focus somewhere sensible.
      heading.current?.focus();
    }, DELETE_MS);
  }

  let dialog: ReactNode = null;
  if (pending) {
    dialog = (
      <DeleteConfirmDialog
        returnFocusRef={opener}
        title="Delete this Item?"
        confirmLabel="Delete Item"
        busyLabel="Deleting…"
        busy={busy}
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      >
        This Item, its Thumbnail and its Tags go for good. This can&rsquo;t be undone.
      </DeleteConfirmDialog>
    );
  }

  return (
    <main className="min-h-screen bg-canvas px-4 pt-10 pb-28 font-sans sm:px-8">
      <div className="mx-auto max-w-[1080px]">
        <h1
          ref={heading}
          tabIndex={-1}
          className="mb-6 text-xl/[26px] font-[525] text-text-heading outline-none"
        >
          Library <span className="text-text-muted">· {items.length} Items</span>
        </h1>
        {items.length === 0 ? (
          <p className="text-[15px]/6 text-text-secondary">
            Every Item is gone. Press R to bring the sample Library back.
          </p>
        ) : (
          <section aria-label="Items" className="columns-1 gap-4 sm:columns-2 lg:columns-3">
            {items.map((item) => (
              <ProtoCard
                key={item.id}
                item={item}
                {...slots({
                  item,
                  ask: (el) => {
                    opener.current = el;
                    setPending(item);
                  },
                })}
              />
            ))}
          </section>
        )}
      </div>
      {dialog}
    </main>
  );
}
