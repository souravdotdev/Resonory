import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

/** The paragraph under a section's heading: Body text, 15px, 17px from 640px. */
export function Lead({ className, ...props }: ComponentPropsWithRef<"p">) {
  return (
    <p
      {...props}
      className={cn(
        "text-[15px] leading-6 text-pretty text-text-body sm:text-[17px] sm:leading-7",
        className,
      )}
    />
  );
}

/** The small line under a signup form: Tertiary text, 13px. */
export function FinePrint({ className, ...props }: ComponentPropsWithRef<"p">) {
  return <p {...props} className={cn("mt-4 text-[13px] leading-5 text-text-muted", className)} />;
}
