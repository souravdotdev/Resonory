import { describe, expect, it, vi } from "vitest";
import { logger } from "@/logger";
import { createKeepAliveHandler } from "./handler";

const SECRET = "test-secret";

function setUp({
  secret = SECRET,
  queryDatabase = vi.fn(async () => {}),
}: { secret?: string; queryDatabase?: () => Promise<void> } = {}) {
  return {
    handler: createKeepAliveHandler({ getSecret: () => secret, queryDatabase }),
    queryDatabase,
  };
}

function get(authorization?: string) {
  return new Request("http://localhost/api/keep-alive", {
    headers: authorization === undefined ? {} : { authorization },
  });
}

describe("GET /api/keep-alive", () => {
  it("queries the database once and answers ok, uncached", async () => {
    const { handler, queryDatabase } = setUp();

    const response = await handler(get(`Bearer ${SECRET}`));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(queryDatabase).toHaveBeenCalledTimes(1);
  });

  it.each([undefined, "", "Bearer ", "Bearer wrong", SECRET])(
    "refuses the authorization %j without querying",
    async (authorization) => {
      const { handler, queryDatabase } = setUp();

      const response = await handler(get(authorization));

      expect(response.status).toBe(401);
      expect(queryDatabase).not.toHaveBeenCalled();
    },
  );

  it.each(["Bearer ", "Bearer undefined"])(
    "refuses %j when no secret is configured",
    async (authorization) => {
      const queryDatabase = vi.fn(async () => {});
      const handler = createKeepAliveHandler({ getSecret: () => undefined, queryDatabase });

      expect((await handler(get(authorization))).status).toBe(401);
      expect(queryDatabase).not.toHaveBeenCalled();
    },
  );

  it("answers 500 and logs only the error's code when the query fails", async () => {
    const logged = vi.spyOn(logger, "error").mockImplementation(() => undefined as never);
    const failure = Object.assign(new Error("Tenant or user not found"), { code: "XX000" });
    const { handler } = setUp({ queryDatabase: () => Promise.reject(failure) });

    const response = await handler(get(`Bearer ${SECRET}`));

    expect(response.status).toBe(500);
    expect(logged).toHaveBeenCalledWith(
      { err: "Error (XX000)" },
      "Keep-alive could not query the database",
    );
    logged.mockRestore();
  });
});
