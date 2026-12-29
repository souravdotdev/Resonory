import { z } from "zod";
import type { EmailSender } from "./email-sender";

const SEND_URL = "https://api.resend.com/emails";
const FROM = "Resonory <hello@resonory.com>";

/** Resend's answer to an accepted send: `{ id: "..." }`. */
const SendResponseSchema = z.object({ id: z.string() });

export interface ResendConfig {
  apiKey: string;
}

/** The waitlist logs an error's code but never its message, so the code says why a send failed. */
function sendError(message: string, code: string): Error {
  return Object.assign(new Error(message), { code });
}

/**
 * Sends through Resend's REST API with plain `fetch`. Throws unless Resend
 * answers 2xx with an email id. An error it raises says the status at most,
 * never the key, the address or the response body.
 */
export function createResendEmailSender(config: ResendConfig): EmailSender {
  return {
    async send(message) {
      const response = await fetch(SEND_URL, {
        method: "POST",
        headers: {
          authorization: `Bearer ${config.apiKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from: FROM,
          to: message.to,
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
      });

      if (!response.ok) {
        throw sendError(`Resend answered ${response.status}`, `RESEND_${response.status}`);
      }

      // Unreadable counts as no id. The error is dropped: a JSON parse error quotes the body.
      const body: unknown = await response.json().catch(() => undefined);
      const answer = SendResponseSchema.safeParse(body);
      if (!answer.success) {
        throw sendError(`Resend answered ${response.status} without an email id`, "RESEND_NO_ID");
      }
      return "sent";
    },
  };
}
