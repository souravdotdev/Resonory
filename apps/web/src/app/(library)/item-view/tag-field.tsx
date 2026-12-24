import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Combobox } from "@base-ui/react/combobox";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { isInToast } from "@/components/toast-focus";
import { fetchTags } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { endSessionOrFail } from "../end-session-or-fail";
import { asTagName } from "../library-tags";
import { useSession } from "../session-gate";

const tagsFailure = tryFailure("tags-load-failed");

/** The names of the User's Tags, most recently used first, loaded when the field opens; null until they arrive. */
function useTagNames(): string[] | null {
  const { endSession } = useSession();
  const [names, setNames] = useState<string[] | null>(null);

  useEffect(() => {
    let stale = false;
    tagsFailure.begin();
    fetchTags().then(
      (tags) => {
        if (!stale) setNames(tags.map(({ name }) => name));
      },
      (error: unknown) => {
        if (stale) return;
        setNames([]);
        endSessionOrFail(error, endSession, () =>
          tagsFailure.fail(
            "We couldn't load your Tags just now. You can still add one by typing its name.",
          ),
        );
      },
    );
    return () => {
      stale = true;
      tagsFailure.clear();
    };
  }, [endSession]);

  return names;
}

/** What the field says in place of, or under, what it offers. */
function noteFor(typedName: string, onItem: boolean, loading: boolean, rows: number): string {
  if (onItem) return `“${typedName}” is already on this Item.`;
  if (rows > 0) return "";
  return loading ? "Loading your Tags…" : "Type a name to create a Tag.";
}

interface FieldState {
  text: string;
  edits: number;
  highlighted?: string | undefined;
}

/**
 * The field that puts Tags on the open Item (DESIGN.md "Item view"): a combobox that offers the User's Tags,
 * narrowed by what is typed, and a new Tag by that name. It is there while it is open, and takes focus. Enter
 * adds the highlighted row, or else what was typed; no row is highlighted until the User picks one, so a Tag
 * that only contains the typed text is never added in its place. The text goes once its Tag is on the Item,
 * and stays when that fails, or when the User has typed or gone to another row meanwhile. A highlight stays
 * on its Tag when the rows change, and goes with it.
 *
 * The list is drawn over the view, outside its scroll. Escape is answered here, before the view's own
 * listener on the document, which would close the view too.
 */
export function TagField({
  item,
  onAdd,
  isGoingOn,
  onClose,
  onLeave,
}: {
  item: ItemCard;
  /** Adds a Tag by the name typed or picked, and says whether it did. */
  onAdd: (name: string) => Promise<boolean>;
  /** Whether a Tag by this name has been asked for and not answered yet. */
  isGoingOn: (name: string) => boolean;
  /** The User closed the field from inside it, so focus needs a new place. */
  onClose: () => void;
  /** The User pressed or tabbed somewhere else, which has the focus. */
  onLeave: () => void;
}) {
  const names = useTagNames();
  // `edits` counts the User's changes to the text; `highlighted` is the name in the row Enter would add.
  const [{ text, edits, highlighted }, setField] = useState<FieldState>({ text: "", edits: 0 });
  const input = useRef<HTMLInputElement>(null);

  const typedName = asTagName(text);
  const onItem = new Set(item.tags.map(({ name }) => name));
  const matches = (names ?? []).filter((name) => !onItem.has(name) && name.includes(typedName));
  const isNew = typedName !== "" && !onItem.has(typedName) && !matches.includes(typedName);
  const rows = isNew ? [...matches, typedName] : matches;
  const note = noteFor(typedName, onItem.has(typedName), names === null, rows.length);

  // Base UI moves the highlight along with its row while the text stays the same, but once the row is gone it
  // leaves the highlight at that place in the list, which is now another Tag's, and has no way to clear it. A
  // list with no rows does: it reports the highlight gone, which draws the rows again before anything is painted.
  const highlightLost = highlighted !== undefined && !rows.includes(highlighted);

  // A toast that goes while it has focus gives it to the view, but the User was typing here.
  useEffect(() => {
    const field = input.current;
    const view = field?.closest<HTMLElement>('[role="dialog"]');
    if (!field || !view) return;
    const takeFocusBack = ({ target, relatedTarget }: FocusEvent) => {
      if (target !== view || relatedTarget === field) return;
      // Once whoever is moving focus is done: `moveFocus` tries again when it doesn't stay.
      queueMicrotask(() => field.focus({ preventScroll: true }));
    };
    view.addEventListener("focusin", takeFocusBack);
    return () => view.removeEventListener("focusin", takeFocusBack);
  }, []);

  async function add(name: string) {
    if (!(await onAdd(name))) return;
    setField((now) => {
      const movedOn =
        now.edits !== edits ||
        (now.highlighted !== undefined && now.highlighted !== asTagName(name));
      return movedOn ? now : { ...now, text: "" };
    });
  }

  function onKeyDown(event: KeyboardEvent & { preventBaseUIHandler: () => void }) {
    if (event.key !== "Escape" && event.key !== "Enter") return;
    if (event.nativeEvent.isComposing) {
      // The key is the input method's: it neither adds a half-composed name nor closes anything.
      event.stopPropagation();
      event.preventBaseUIHandler();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      event.preventBaseUIHandler();
      onClose();
    } else if (event.repeat || highlighted === undefined) {
      event.preventDefault();
      event.preventBaseUIHandler();
      if (!event.repeat && typedName !== "" && !onItem.has(typedName)) void add(text);
    }
  }

  return (
    <Combobox.Root<string>
      open
      onOpenChange={(open, { reason, event }) => {
        if (open) return;
        // Closing a toast, or reading one, loses nothing that was typed.
        const to = reason === "focus-out" ? (event as FocusEvent).relatedTarget : event.target;
        if (to instanceof Element && isInToast(to)) return;
        if (reason === "outside-press" || reason === "focus-out") onLeave();
        else if (reason === "close-press" || reason === "escape-key") onClose();
      }}
      items={highlightLost ? [] : rows}
      filter={null}
      value={null}
      onValueChange={(name, details) => {
        // Nothing is ever selected: a row adds its Tag, and the list stays open for the next.
        details.cancel();
        if (name !== null) void add(isNew && name === typedName ? text : name);
      }}
      inputValue={text}
      onInputValueChange={(next, { reason }) => {
        if (reason !== "input-change") return;
        setField((now) => ({ ...now, text: next, edits: now.edits + 1 }));
      }}
      onItemHighlighted={(name) => {
        setField((now) => ({ ...now, highlighted: name }));
      }}
    >
      <Combobox.Input
        ref={input}
        autoFocus
        aria-label="Add a Tag"
        placeholder="Tag name"
        enterKeyHint="done"
        onKeyDown={onKeyDown}
        className="h-7 w-[180px] max-w-full rounded-[14px] border border-control-border bg-surface-card px-3 text-[14px]/5 text-text-heading outline-offset-2 outline-text-heading placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-solid"
      />
      <Combobox.Portal>
        <Combobox.Positioner
          align="start"
          sideOffset={6}
          collisionPadding={16}
          className="z-[60] data-anchor-hidden:invisible"
        >
          <Combobox.Popup className="max-h-[min(300px,var(--available-height))] w-[260px] max-w-(--available-width) origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-[14px] bg-surface-strong p-1.5 font-sans shadow-[0_24px_48px_-16px_rgb(0_0_0/0.6),0_2px_8px_rgb(0_0_0/0.35)] transition-[opacity,scale] duration-150 ease-spring data-starting-style:scale-[0.96] data-starting-style:opacity-0">
            <Combobox.List aria-label="Tags to add" className="outline-none">
              {(name: string) => (
                <Combobox.Item
                  key={name}
                  value={name}
                  className={`flex min-h-11 cursor-pointer items-center rounded-[10px] px-3 py-2 text-sm/5 text-text-heading outline-none select-none data-highlighted:bg-fill-hover lg:min-h-9 ${
                    isGoingOn(name) ? "opacity-50" : ""
                  }`}
                >
                  <span className="min-w-0 wrap-anywhere">
                    {isNew && name === typedName ? `Create “${name}”` : name}
                  </span>
                </Combobox.Item>
              )}
            </Combobox.List>
            {/* Always here, so a screen reader is already watching it when it has something to say. */}
            <Combobox.Status className="text-sm/5 wrap-anywhere text-text-secondary">
              {note && <p className="px-3 py-2">{note}</p>}
            </Combobox.Status>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
