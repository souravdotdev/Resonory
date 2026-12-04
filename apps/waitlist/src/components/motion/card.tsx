// beui.dev/components/motion/card, trimmed to what the feature cards use.

import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export type CardProps = ComponentPropsWithRef<"div">;

/**
 * A surface that frames one block of content: the Card fill, a 1px edge and
 * a rounded corner. Each part pads itself on the inline axis; the root owns
 * the block padding and the gap. Its colours change on the spring.
 */
export function Card({ className, ...props }: CardProps) {
  return (
    <div
      {...props}
      data-slot="card"
      className={cn(
        "relative flex flex-col gap-6 rounded-2xl border border-transparent bg-card py-6 text-card-foreground",
        "transition-[border-color,background-color] duration-200 ease-spring",
        className,
      )}
    />
  );
}

export type CardHeaderProps = ComponentPropsWithRef<"div">;

/** The title and the description. */
export function CardHeader({ className, ...props }: CardHeaderProps) {
  return (
    <div
      {...props}
      data-slot="card-header"
      className={cn("grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6", className)}
    />
  );
}

export interface CardTitleProps extends ComponentPropsWithRef<"div"> {
  /** Heading level, when the card starts a section. Default "div". */
  as?: "div" | "h2" | "h3" | "h4";
}

export function CardTitle({ as: Tag = "div", className, ...props }: CardTitleProps) {
  return (
    <Tag
      {...props}
      data-slot="card-title"
      className={cn("text-base leading-snug font-medium text-foreground", className)}
    />
  );
}

export type CardDescriptionProps = ComponentPropsWithRef<"p">;

export function CardDescription({ className, ...props }: CardDescriptionProps) {
  return (
    <p
      {...props}
      data-slot="card-description"
      className={cn("text-sm leading-relaxed text-muted-foreground", className)}
    />
  );
}
