import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

// The Library's card: Card surface, 12px radius, a 1px hairline edge, 12px padding. It is a plain
// surface; a card that is a link or button adds its own hover and focus treatment.
export function Card({ children, className, ...props }: CardProps) {
  return (
    <div
      {...props}
      className={[
        "rounded-[12px] border border-hairline bg-surface-card p-3 text-text-heading",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
