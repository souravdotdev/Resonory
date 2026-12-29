import { createKeepAliveHandler, queryDatabase } from "@/keep-alive";
import { getEnv } from "@/env";

export const GET = createKeepAliveHandler({
  getSecret: () => getEnv().KEEP_ALIVE_SECRET,
  queryDatabase,
});
