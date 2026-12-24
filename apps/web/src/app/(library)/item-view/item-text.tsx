import { useEffect, useId, useState } from "react";
import type { ItemCard, ItemDetail, ItemType } from "@resonory/shared/schemas/items";
import { ApiError, fetchItem } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { endSessionOrFail } from "../end-session-or-fail";
import { useSession } from "../session-gate";

/** What the Text is, for the Item types where it is something in particular (Items glossary, "Text"). */
const LABELS: Partial<Record<ItemType, string>> = {
  article: "Article",
  post: "Post",
  video: "Captions",
  audio: "Transcript or show notes",
};

/** How often the view of a Processing Item looks again for what Processing found. */
const POLL_MS = 5_000;

/**
 * An Item's Text, which its card doesn't hold, so it is fetched when the view opens and fills in under the
 * details. The answer holds the Item's card too, newer than the Library's (it may have been Processing then),
 * and what `beginLoad` returns hands that on, so the details never lag behind the Text. While the Item is
 * Processing it looks again every five seconds, unless the tab is hidden. Nothing shows while it loads or when
 * the Item has none. A failed load is an error toast that goes with the view, and an ended Session goes to the gate. Give
 * it the Item's id as its `key`: another Item then starts afresh, and an answer still on its way for the last
 * one is ignored.
 */
export function ItemText({
  itemId,
  beginLoad,
}: {
  itemId: string;
  /**
   * Called each time a load starts; what it returns is called with the Item's card as it is now, once that load
   * is answered. Keep it the same function: a new one loads the Text again.
   */
  beginLoad: (itemId: string) => (card: ItemCard) => void;
}) {
  const { endSession } = useSession();
  const labelId = useId();
  const [detail, setDetail] = useState<ItemDetail | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stale = false;
    let shown = false;
    let timer: number | undefined;
    const failure = tryFailure(`item-text-failed:${itemId}`);
    failure.begin();
    // The next look is only planned once this one is answered, so answers can't arrive out of order.
    const lookLater = () => {
      timer = window.setTimeout(() => {
        if (document.visibilityState === "visible") look();
        else lookLater();
      }, POLL_MS);
    };
    const look = () => {
      const onLoaded = beginLoad(itemId);
      void fetchItem(itemId).then(
        (loaded) => {
          if (stale) return;
          shown = true;
          const { text: _text, ...card } = loaded;
          setDetail(loaded);
          onLoaded(card);
          if (loaded.status === "processing") lookLater();
        },
        (error: unknown) => {
          if (stale) return;
          endSessionOrFail(error, endSession, () => {
            // Deleted elsewhere since the Library loaded: trying again can't bring it back.
            if (error instanceof ApiError && error.status === 404) {
              failure.fail("This Item is no longer in your Library. It may have been deleted.");
              return;
            }
            // A later look failing leaves what is already shown; only the first load is an error.
            if (shown) {
              lookLater();
              return;
            }
            failure.fail(
              "We couldn't load this Item's Text just now. Check your connection and try again.",
              { label: "Try again", onClick: () => setAttempt((count) => count + 1) },
            );
          });
        },
      );
    };
    look();
    return () => {
      stale = true;
      window.clearTimeout(timer);
      failure.clear();
    };
  }, [itemId, attempt, endSession, beginLoad]);

  if (!detail?.text) return null;
  return (
    <section aria-labelledby={labelId} className="flex flex-col gap-3">
      <h3 id={labelId} className="text-sm/5 font-[550] tracking-[-0.015em] text-text-heading">
        {(detail.type && LABELS[detail.type]) ?? "Text"}
      </h3>
      <div className="flex flex-col gap-4 text-[15px]/6 wrap-anywhere text-text-body">
        {detail.text.split(/\n{2,}/).map((paragraph, index) => (
          <p key={index} className="whitespace-pre-line">
            {paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}
