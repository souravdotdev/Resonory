import { describeError } from "@resonory/logger";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createResendEmailSender } from "./resend-email-sender";

const MESSAGE = {
  to: "ada@example.com",
  subject: "Hello",
  html: "<p>Hello</p>",
  text: "Hello",
};

const ACCEPTED = { id: "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794" };

function stubFetch(response: Response) {
  const fetchStub = vi.fn<typeof fetch>(async () => response);
  vi.stubGlobal("fetch", fetchStub);
  return fetchStub;
}

function sentRequest(fetchStub: ReturnType<typeof stubFetch>) {
  const [url, init] = fetchStub.mock.calls[0] ?? [];
  return {
    url,
    init,
    body: JSON.parse(String(init?.body)) as Record<string, unknown>,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createResendEmailSender", () => {
  it("POSTs once to Resend's send endpoint with a Bearer key and a JSON body", async () => {
    const fetchStub = stubFetch(Response.json(ACCEPTED));

    const result = await createResendEmailSender({ apiKey: "test-key" }).send(MESSAGE);

    expect(result).toBe("sent");
    expect(fetchStub).toHaveBeenCalledTimes(1);
    const { url, init, body } = sentRequest(fetchStub);
    expect(url).toBe("https://api.resend.com/emails");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-key");
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
    expect(body).toEqual({
      from: "Resonory <hello@resonory.com>",
      to: "ada@example.com",
      subject: "Hello",
      html: "<p>Hello</p>",
      text: "Hello",
    });
  });

  it("sends no reply-to", async () => {
    const fetchStub = stubFetch(Response.json(ACCEPTED));

    await createResendEmailSender({ apiKey: "test-key" }).send(MESSAGE);

    const { body } = sentRequest(fetchStub);
    expect(body).not.toHaveProperty("reply_to");
    expect(body).not.toHaveProperty("replyTo");
  });

  it.each([
    [401, "validation_error"],
    [429, "daily_quota_exceeded"],
  ])("throws on a %i, naming only the status", async (status, name) => {
    stubFetch(Response.json({ name, message: "No mail for ada@example.com" }, { status }));

    const failure = createResendEmailSender({ apiKey: "test-key" }).send(MESSAGE);

    // The exact error: no key, no address and nothing from the response body.
    await expect(failure).rejects.toThrow(
      Object.assign(new Error(`Resend answered ${status}`), { code: `RESEND_${status}` }),
    );
  });

  it.each([
    ["has no id", {}],
    ["has an id that is not a string", { id: 1 }],
  ])("throws when a 2xx body %s", async (_case, body) => {
    stubFetch(Response.json(body));

    await expect(createResendEmailSender({ apiKey: "test-key" }).send(MESSAGE)).rejects.toThrow(
      "Resend answered 200 without an email id",
    );
  });

  it("throws when the body is not JSON, without quoting it", async () => {
    stubFetch(new Response("ada@example.com"));

    await expect(createResendEmailSender({ apiKey: "test-key" }).send(MESSAGE)).rejects.toThrow(
      Object.assign(new Error("Resend answered 200 without an email id"), { code: "RESEND_NO_ID" }),
    );
  });

  // The logs keep an error's name and code only, so the code has to say why.
  it.each([
    [401, "Error (RESEND_401)"],
    [403, "Error (RESEND_403)"],
    [429, "Error (RESEND_429)"],
  ])("gives a %i a code the logs can show", async (status, logged) => {
    stubFetch(Response.json({ message: "No mail for ada@example.com" }, { status }));

    const failure: unknown = await createResendEmailSender({ apiKey: "test-key" })
      .send(MESSAGE)
      .catch((error: unknown) => error);

    expect(describeError(failure)).toBe(logged);
  });

  it("gives a 2xx without an email id its own code", async () => {
    stubFetch(Response.json({}));

    const failure: unknown = await createResendEmailSender({ apiKey: "test-key" })
      .send(MESSAGE)
      .catch((error: unknown) => error);

    expect(describeError(failure)).toBe("Error (RESEND_NO_ID)");
  });

  it("lets a network failure through", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );

    await expect(createResendEmailSender({ apiKey: "test-key" }).send(MESSAGE)).rejects.toThrow(
      "fetch failed",
    );
  });
});
