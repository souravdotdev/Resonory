"use client";

import { CircleAlert, Check, LoaderCircle } from "lucide-react";
import { Toaster as Sonner } from "sonner";

/**
 * sonner's toaster in DESIGN.md's Toast style: Raised, 12px radius, 10px by
 * 14px padding, the Palette shadow and `body-sm` Body, up to 400px wide,
 * bottom right. A confirmation leads with a Green check; a failure leads
 * with a Red warning and is set in Red. Toasts stay 4 seconds; a caller
 * passes `duration: Infinity` for a failure, which then waits to be closed.
 */
export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      offset={24}
      mobileOffset={16}
      gap={8}
      duration={4000}
      icons={{
        success: <Check className="size-4 text-success" strokeWidth={2.5} />,
        error: <CircleAlert className="size-4 text-danger" strokeWidth={2} />,
        loading: (
          <LoaderCircle className="size-4 animate-spin text-text-secondary" strokeWidth={2} />
        ),
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full max-w-[400px] items-center gap-2.5 rounded-xl bg-surface-strong px-3.5 py-2.5 font-sans text-[13px] leading-5 text-text-body shadow-[0_24px_48px_-16px_rgb(0_0_0/0.6),0_2px_8px_rgb(0_0_0/0.35)]",
          icon: "flex shrink-0 items-center",
          content: "min-w-0 flex-1",
          title: "text-pretty",
          error: "text-danger",
          closeButton:
            "order-last ml-1 grid size-6 shrink-0 cursor-pointer place-items-center rounded-md text-text-secondary transition-colors duration-200 ease-spring hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-heading",
        },
      }}
    />
  );
}
