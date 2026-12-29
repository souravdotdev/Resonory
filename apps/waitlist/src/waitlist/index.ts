import { getDb } from "@/db";
import { getEnv } from "@/env";
import { createDrizzleWaitlistStore } from "./drizzle-store";
import type { EmailSender } from "./email-sender";
import { createLoggingEmailSender } from "./logging-email-sender";
import { createResendEmailSender } from "./resend-email-sender";

export { createJoinWaitlistHandler } from "./handler";
export type { EmailMessage, EmailSender } from "./email-sender";
export type { NewWaitlistEntry, WaitlistStore } from "./store";

/** The app's Waitlist store, backed by its own lazily opened Postgres connection. */
export const waitlistStore = createDrizzleWaitlistStore(getDb);

/**
 * Resend when `RESEND_API_KEY` is set, otherwise a sender that only logs.
 * The environment is read on each send, so a build never needs the key.
 */
export const emailSender: EmailSender = {
  send(message) {
    const { RESEND_API_KEY } = getEnv();
    const sender = RESEND_API_KEY
      ? createResendEmailSender({ apiKey: RESEND_API_KEY })
      : createLoggingEmailSender();
    return sender.send(message);
  },
};
