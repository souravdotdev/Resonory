"use client";

import { useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { HONEYPOT_FIELD, INVALID_EMAIL_MESSAGE, WaitlistEmailSchema } from "./request";
import { useSignup } from "./signup";

/**
 * A signup form: the email field with its "Join the waitlist" button, and
 * any error in Red under it. Every form on the page shares one signup state
 * (`SignupProvider`), so once the visitor joins through one, each shows
 * "You're on the list." in place of its field.
 */
export function WaitlistForm({ className }: { className?: string }) {
  const { joined, join } = useSignup();
  const fieldId = useId();
  const errorId = useId();
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (joining) return;

    // The same email rule the endpoint enforces, so a typo never leaves the page.
    const parsed = WaitlistEmailSchema.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? INVALID_EMAIL_MESSAGE);
      return;
    }

    setError(null);
    setJoining(true);
    const failure = await join(parsed.data, company);
    setJoining(false);
    if (failure) setError(failure);
  }

  if (joined) {
    return (
      <div className={cn("w-full max-w-[480px]", className)}>
        <p
          role="status"
          className="flex h-[54px] items-center justify-center text-[15px] leading-6 font-medium text-text-heading"
        >
          You&rsquo;re on the list.
        </p>
      </div>
    );
  }

  return (
    <form
      aria-label="Join the waitlist"
      onSubmit={handleSubmit}
      noValidate
      className={cn("w-full max-w-[480px]", className)}
    >
      <label htmlFor={fieldId} className="sr-only">
        Email address
      </label>
      {/*
       * The design system's one exception for focus: the field shows no
       * outline; its edge brightens and its fill steps up to Raised instead.
       */}
      <div className="flex items-center gap-2 rounded-[14px] border border-control-border bg-surface-card py-1.5 pr-1.5 pl-4 transition-[border-color,background-color] duration-200 ease-spring focus-within:border-[#f0f0f099] focus-within:bg-surface-strong">
        <input
          id={fieldId}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            // Fixing the address takes the error away; the next submit checks it again.
            setError(null);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-10 min-w-0 flex-auto bg-transparent text-[15px] leading-6 text-text-heading caret-text-heading outline-none placeholder:text-text-muted"
        />
        <button
          type="submit"
          disabled={joining}
          className="h-10 shrink-0 cursor-pointer rounded-[10px] bg-accent px-4 text-sm leading-5 font-[550] tracking-[-0.015em] whitespace-nowrap text-on-accent transition-[background-color,transform] duration-200 ease-spring hover:bg-accent-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-heading active:scale-98 disabled:cursor-default disabled:bg-accent-active"
        >
          {joining ? "Joining…" : "Join the waitlist"}
        </button>
      </div>
      {/* Honeypot: hidden from people and screen readers, never focusable. */}
      <div aria-hidden="true" className="sr-only">
        <label>
          Company
          <input
            type="text"
            name={HONEYPOT_FIELD}
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
          />
        </label>
      </div>
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-3 flex items-center justify-center gap-2 text-[13px] leading-5 text-danger"
        >
          <CircleAlert aria-hidden="true" size={16} className="shrink-0" />
          {error}
        </p>
      )}
    </form>
  );
}
