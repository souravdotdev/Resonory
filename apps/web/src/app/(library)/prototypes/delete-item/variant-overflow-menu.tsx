"use client";

import { useRef } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { DotsThree, Trash } from "@phosphor-icons/react";
import { FakeLibrary } from "./fake-library";

function OverflowMenu({
  label,
  onDelete,
}: {
  label: string;
  onDelete: (opener: HTMLElement) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const chose = useRef(false);

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          ref={trigger}
          type="button"
          aria-label={`More actions for ${label}`}
          // 40px to press, pulled into the 20px header row so the card does not grow.
          className="-mx-2.5 -my-2.5 grid size-10 cursor-pointer place-items-center rounded-full text-text-secondary outline-offset-0 outline-text-heading transition-colors duration-150 ease-spring hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid data-[state=open]:bg-fill-hover data-[state=open]:text-text-heading"
        >
          <DotsThree size={20} weight="bold" aria-hidden />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          collisionPadding={16}
          // Choosing Delete opens the dialog only once the menu has closed: while it is open, the menu's focus
          // trap would pull focus out of the dialog. The dialog, not the trigger, then takes focus.
          onCloseAutoFocus={(event) => {
            if (!chose.current) return;
            chose.current = false;
            event.preventDefault();
            if (trigger.current) onDelete(trigger.current);
          }}
          className="proto-menu z-20 w-48 rounded-[14px] bg-surface-strong p-1.5 font-sans shadow-[0_24px_48px_-16px_rgb(0_0_0/0.6),0_2px_8px_rgb(0_0_0/0.35)]"
        >
          <DropdownMenu.Item
            onSelect={() => {
              chose.current = true;
            }}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-[10px] px-3 text-sm/5 text-danger outline-none select-none data-[highlighted]:bg-fill-hover"
          >
            <Trash size={16} aria-hidden />
            Delete Item…
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/**
 * Overflow menu. Axis: interaction model. A quiet "more" button at the end of the header row opens a small
 * menu; Delete is a red entry in it. Two presses to the dialog, but the card stays calm and the menu has
 * room for whatever actions come next.
 */
export function OverflowMenuVariant() {
  return (
    <FakeLibrary
      slots={({ item, ask }) => ({
        headerEnd: <OverflowMenu label={item.title ?? item.sourceUrl} onDelete={ask} />,
      })}
    />
  );
}
