import type { ReactNode } from "react";
import { ArrowLeft, CaretLeft, CaretRight, X } from "@phosphor-icons/react";
import { IconButton } from "@/components/icon-button";
import type { ItemSteps } from "./item-steps";
import { closeItem, moveToItem } from "./open-item";

/**
 * The left of the Item view's bar: the way out, a cross on the modal and a back arrow on the sheet, then the
 * way to the previous and next Item, each disabled when there is none.
 */
export function ViewBarStart({ previousId, nextId }: ItemSteps) {
  return (
    <div className="-ml-2 flex items-center gap-2">
      <IconButton label="Close" onClick={closeItem}>
        <ArrowLeft size={20} aria-hidden className="lg:hidden" />
        <X size={20} aria-hidden className="hidden lg:block" />
      </IconButton>
      <div className="flex items-center">
        <StepButton label="Previous Item" itemId={previousId}>
          <CaretLeft size={20} aria-hidden />
        </StepButton>
        <StepButton label="Next Item" itemId={nextId}>
          <CaretRight size={20} aria-hidden />
        </StepButton>
      </div>
    </div>
  );
}

function StepButton({
  label,
  itemId,
  children,
}: {
  label: string;
  itemId: string | null;
  children: ReactNode;
}) {
  return (
    <IconButton
      label={label}
      disabled={itemId === null}
      onClick={() => itemId !== null && moveToItem(itemId)}
    >
      {children}
    </IconButton>
  );
}
