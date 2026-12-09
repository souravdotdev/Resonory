import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  /** Primary is the one filled button a view exists for; secondary is every other action; quiet is low weight (DESIGN.md's ghost); danger is only the confirm of a destructive action, never what opens its dialog. */
  variant?: ButtonVariant;
}

// 40px tall, 10px radius, card-title type (Resonory Primary 550, 14/20). Colour and edge change over
// 150ms and the press scale over 300ms, both on the spring; base.css removes every transition under
// reduced motion. Focus is a 2px Primary outline that appears at once (it is not in the transition list).
const base =
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-transparent " +
  "text-sm/5 font-[550] whitespace-nowrap " +
  "[transition:background-color_150ms_var(--ease-spring),color_150ms_var(--ease-spring),border-color_150ms_var(--ease-spring),transform_300ms_var(--ease-spring)] " +
  "outline-offset-2 outline-text-heading focus-visible:outline-2 focus-visible:outline-solid " +
  "enabled:active:scale-97 disabled:cursor-default";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent px-4 text-on-accent enabled:hover:bg-accent-active enabled:active:bg-accent-active " +
    "disabled:bg-accent-disabled disabled:text-text-secondary",
  secondary:
    "border-control-border bg-surface-strong px-4 text-text-heading enabled:hover:border-text-muted " +
    "disabled:border-hairline disabled:text-text-secondary",
  quiet:
    "px-3 text-text-body enabled:hover:bg-fill-hover enabled:hover:text-text-heading " +
    "disabled:text-text-secondary",
  // Raised fill, Red label and edge; hover steps the fill down to Card, label and edge stay Red.
  danger:
    "border-danger bg-surface-strong px-4 text-danger enabled:hover:bg-surface-card " +
    "disabled:border-hairline disabled:text-text-secondary",
};

export function Button({
  children,
  variant = "primary",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={[base, variants[variant], className].filter(Boolean).join(" ")}
    >
      {children}
    </button>
  );
}
