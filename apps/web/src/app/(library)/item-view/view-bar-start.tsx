import { ArrowLeft, X } from "@phosphor-icons/react";
import { closeItem } from "./open-item";

/** The left of the Item view's bar: the way out, a cross on the modal and a back arrow on the sheet. */
export function ViewBarStart() {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="Close"
        title="Close"
        onClick={closeItem}
        className="-ml-2 grid size-9 cursor-pointer place-items-center rounded-[10px] text-text-secondary outline-offset-0 outline-text-heading transition-colors duration-150 ease-spring hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid"
      >
        <ArrowLeft size={20} aria-hidden className="lg:hidden" />
        <X size={20} aria-hidden className="hidden lg:block" />
      </button>
    </div>
  );
}
