"use client";

import { createContext, useContext, useState } from "react";
import { ErrorResponseSchema } from "@resonory/shared/schemas/common";
import { HONEYPOT_FIELD, SERVER_ERROR_MESSAGE } from "./request";

/** Where the visitor came from: `utm_source`, or else the referring site's host. */
function currentSource(): string | undefined {
  const utmSource = new URLSearchParams(window.location.search).get("utm_source")?.trim();
  if (utmSource) return utmSource;

  if (!document.referrer) return undefined;
  try {
    const { host } = new URL(document.referrer);
    return host && host !== window.location.host ? host : undefined;
  } catch {
    return undefined;
  }
}

async function errorMessageFrom(response: Response): Promise<string> {
  try {
    const parsed = ErrorResponseSchema.safeParse(await response.json());
    if (parsed.success) return parsed.data.error.message;
  } catch {
    // Not JSON: fall through to the generic message.
  }
  return SERVER_ERROR_MESSAGE;
}

interface Signup {
  /** Whether the visitor has joined, through any form on the page. */
  joined: boolean;
  /**
   * Posts an already validated email (and the honeypot's value) to the
   * waitlist endpoint. Resolves to the error to show, or null once joined.
   */
  join(email: string, honeypot: string): Promise<string | null>;
}

const SignupContext = createContext<Signup | null>(null);

/**
 * The page's one signup state, shared by every signup form under it, so
 * joining through one form shows them all as joined.
 */
export function SignupProvider({ children }: { children: React.ReactNode }) {
  const [joined, setJoined] = useState(false);

  async function join(email: string, honeypot: string): Promise<string | null> {
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, source: currentSource(), [HONEYPOT_FIELD]: honeypot }),
      });
      if (!response.ok) return await errorMessageFrom(response);
    } catch {
      return SERVER_ERROR_MESSAGE;
    }
    setJoined(true);
    return null;
  }

  return <SignupContext value={{ joined, join }}>{children}</SignupContext>;
}

export function useSignup(): Signup {
  const signup = useContext(SignupContext);
  if (!signup) throw new Error("useSignup must be used inside a SignupProvider");
  return signup;
}
