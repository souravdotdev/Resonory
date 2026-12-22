import { useEffect, useId, useState } from "react";
import type { ItemDetail, ItemType } from "@resonory/shared/schemas/items";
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

/**
 * An Item's Text, which its card doesn't hold, so it is fetched when the view opens and fills in under the
 * details. Nothing shows while it loads or when the Item has none. A failed load is an error toast that goes
 * with the view, and an ended Session goes to the gate. Give it the Item's id as its `key`: another Item
 * then starts afresh, and an answer still on its way for the last one is ignored.
 */
export function ItemText({ itemId }: { itemId: string }) {
  const { endSession } = useSession();
  const labelId = useId();
  const [detail, setDetail] = useState<ItemDetail | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stale = false;
    const failure = tryFailure(`item-text-failed:${itemId}`);
    failure.begin();
    fetchItem(itemId).then(
      (loaded) => {
        if (!stale) setDetail(loaded);
      },
      (error: unknown) => {
        if (stale) return;
        endSessionOrFail(error, endSession, () => {
          // Deleted elsewhere since the Library loaded: trying again can't bring it back.
          if (error instanceof ApiError && error.status === 404) {
            failure.fail("This Item is no longer in your Library. It may have been deleted.");
            return;
          }
          failure.fail(
            "We couldn't load this Item's Text just now. Check your connection and try again.",
            { label: "Try again", onClick: () => setAttempt((count) => count + 1) },
          );
        });
      },
    );
    return () => {
      stale = true;
      failure.clear();
    };
  }, [itemId, attempt, endSession]);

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
