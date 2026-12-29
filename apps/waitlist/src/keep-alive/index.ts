import { waitlistEntries } from "@resonory/db/schema";
import { getDb } from "@/db";

export { createKeepAliveHandler } from "./handler";

/** Reads one id through the same connection and table a signup uses. */
export async function queryDatabase(): Promise<void> {
  await getDb().select({ id: waitlistEntries.id }).from(waitlistEntries).limit(1);
}
