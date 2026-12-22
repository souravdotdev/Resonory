import type { ButtonHTMLAttributes, ReactNode } from "react";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** What the button does: its accessible name and its tooltip. */
  label: string;
  /** A 20px icon. */
  children: ReactNode;
}

/**
 * DESIGN.md's `button-icon`: a 36px square with a 20px icon, the shared focus outline and the press scale.
 * Disabled, the icon drops to Tertiary, as an enabled one is already Secondary.
 */
export function IconButton({ label, children, className, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={[
        "grid size-9 shrink-0 cursor-pointer place-items-center rounded-[10px] text-text-secondary",
        "[transition:background-color_150ms_var(--ease-spring),color_150ms_var(--ease-spring),transform_300ms_var(--ease-spring)]",
        "outline-offset-2 outline-text-heading focus-visible:outline-2 focus-visible:outline-solid",
        "enabled:hover:bg-fill-hover enabled:hover:text-text-heading enabled:active:scale-97",
        "disabled:cursor-default disabled:text-text-muted",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </button>
  );
}
