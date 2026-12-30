import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MeResponseSchema } from "@resonory/shared/schemas/auth";
import {
  ApiError,
  fetchCurrentUser,
  fetchItem,
  fetchItems,
  fetchTags,
  searchItems,
  signOut,
  startGoogleSignIn,
  tagItem,
  untagItem,
} from "./api";

const card = {
  id: "item-1",
  sourceUrl: "https://example.com/article",
  type: null,
  status: "processing",
  title: null,
  description: null,
  thumbnailUrl: null,
  failureMessage: null,
  createdAt: "2026-04-01T00:00:00.000Z",
  tags: [],
};

const taggedCard = {
  ...card,
  type: "article",
  status: "ready",
  title: "How spaced repetition works",
  tags: [
    { id: "tag-1", name: "memory", source: "ai" },
    { id: "tag-2", name: "learning", source: "user" },
  ],
};

const me = MeResponseSchema.parse({
  id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
  displayName: "Sourav Sanjay",
  email: "sourav@example.com",
  avatarUrl: "https://lh3.googleusercontent.com/a/avatar",
  createdAt: "2026-04-01T00:00:00.000Z",
});

const fetchMock = vi.fn<typeof fetch>();

const respond = (status: number, body: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchItems", () => {
  it("returns the page of Item cards and its next cursor", async () => {
    respond(200, { items: [card], nextCursor: "eyJpZCI6Iml0ZW0tMSJ9" });

    expect(await fetchItems()).toEqual({ items: [card], nextCursor: "eyJpZCI6Iml0ZW0tMSJ9" });
  });

  it("sends the Session cookie, not a development User header", async () => {
    respond(200, { items: [], nextCursor: null });

    await fetchItems();

    const [, init] = fetchMock.mock.calls[0]!;
    expect(init?.credentials).toBe("include");
    expect(new Headers(init?.headers).has("x-user-id")).toBe(false);
  });

  it("returns each card's tags with who applied them", async () => {
    respond(200, { items: [taggedCard], nextCursor: null });

    expect((await fetchItems()).items[0]?.tags).toEqual([
      { id: "tag-1", name: "memory", source: "ai" },
      { id: "tag-2", name: "learning", source: "user" },
    ]);
  });

  it("throws when a card's tag has an unknown source", async () => {
    const tags = [{ id: "tag-1", name: "memory", source: "import" }];
    respond(200, { items: [{ ...card, tags }], nextCursor: null });

    await expect(fetchItems()).rejects.toThrow();
  });

  it("drops fields the card contract doesn't declare", async () => {
    respond(200, { items: [{ ...card, userId: "user-1" }], nextCursor: null });

    const page = await fetchItems();

    expect(page.items[0]).not.toHaveProperty("userId");
  });

  it("throws when the response breaks the list contract", async () => {
    respond(200, [card]);

    await expect(fetchItems()).rejects.toThrow();
  });

  it("throws the error envelope's message when the request fails", async () => {
    respond(401, { error: { code: "unauthorized", message: "Sign in to see your Items" } });

    await expect(fetchItems()).rejects.toThrow("Sign in to see your Items");
  });
});

describe("searchItems", () => {
  it("returns the ids found, sending the search in the body with the Session cookie", async () => {
    respond(200, { itemIds: ["item-2", "item-1"] });
    const { signal } = new AbortController();

    expect(await searchItems("agile teams", signal)).toEqual({ itemIds: ["item-2", "item-1"] });

    const [url, init] = fetchMock.mock.calls[0]!;
    // Never in the address, which access logs keep.
    expect(String(url)).toMatch(/\/items\/search$/);
    expect(init?.method).toBe("POST");
    expect(init?.credentials).toBe("include");
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
    expect(JSON.parse(String(init?.body))).toEqual({ query: "agile teams" });
    expect(init?.signal).toBe(signal);
  });

  it("throws when the answer breaks the contract", async () => {
    respond(200, { items: [] });

    await expect(searchItems("agile", new AbortController().signal)).rejects.toThrow();
  });

  it("throws the error envelope's code when the request fails", async () => {
    respond(401, { error: { code: "unauthorized", message: "Sign in" } });

    await expect(searchItems("agile", new AbortController().signal)).rejects.toMatchObject({
      code: "unauthorized",
      status: 401,
    });
  });
});

describe("fetchItem", () => {
  it("returns the Item's card with its Text, asking with the Session cookie", async () => {
    respond(200, { ...taggedCard, text: "One.\n\nTwo." });

    expect(await fetchItem("item-1")).toEqual({ ...taggedCard, text: "One.\n\nTwo." });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/\/items\/item-1$/);
    expect(init?.credentials).toBe("include");
  });

  it("throws when the answer doesn't say whether the Item has Text", async () => {
    respond(200, taggedCard);

    await expect(fetchItem("item-1")).rejects.toThrow();
  });

  it("throws the error envelope's code when the request fails", async () => {
    respond(404, { error: { code: "not_found", message: "We couldn't find that" } });

    await expect(fetchItem("item-1")).rejects.toMatchObject({ code: "not_found", status: 404 });
  });
});

describe("fetchTags", () => {
  const tags = [
    { id: "tag-2", name: "learning" },
    { id: "tag-1", name: "memory" },
  ];

  it("asks for the User's Tags with the Session cookie and keeps their order", async () => {
    respond(200, tags);

    expect(await fetchTags()).toEqual(tags);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/\/tags$/);
    expect(init?.credentials).toBe("include");
  });

  it("throws when the answer breaks the Tags contract", async () => {
    respond(200, [{ id: "tag-2" }]);

    await expect(fetchTags()).rejects.toThrow();
  });

  it("throws the error envelope's message, code and status when the request fails", async () => {
    respond(401, { error: { code: "unauthorized", message: "Sign in to see your Tags" } });

    await expect(fetchTags()).rejects.toMatchObject({
      message: "Sign in to see your Tags",
      code: "unauthorized",
      status: 401,
    });
  });
});

describe("tagItem", () => {
  const onItem = [{ id: "tag-3", name: "machine-learning", source: "user" }];

  it("sends the name as typed with the Session cookie and returns the Item's Tags", async () => {
    respond(200, onItem);

    expect(await tagItem("item-1", "Machine Learning")).toEqual(onItem);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/\/items\/item-1\/tags$/);
    expect(init?.method).toBe("POST");
    expect(init?.credentials).toBe("include");
    expect(new Headers(init?.headers).get("Content-Type")).toBe("application/json");
    expect(JSON.parse(String(init?.body))).toEqual({ name: "Machine Learning" });
  });

  it("throws when the answer breaks the Tags contract", async () => {
    respond(200, [{ id: "tag-3", name: "machine-learning" }]);

    await expect(tagItem("item-1", "Machine Learning")).rejects.toThrow();
  });

  it("throws the error envelope's message, code and status when the request fails", async () => {
    respond(409, { error: { code: "item_tag_limit", message: "An Item can have 20 Tags" } });

    await expect(tagItem("item-1", "memory")).rejects.toMatchObject({
      message: "An Item can have 20 Tags",
      code: "item_tag_limit",
      status: 409,
    });
  });
});

describe("untagItem", () => {
  const left = [{ id: "tag-2", name: "learning", source: "user" }];

  it("takes the Tag off with the Session cookie and returns the Tags left on the Item", async () => {
    respond(200, left);

    expect(await untagItem("item-1", "tag-1")).toEqual(left);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/\/items\/item-1\/tags\/tag-1$/);
    expect(init?.method).toBe("DELETE");
    expect(init?.credentials).toBe("include");
  });

  it("sends no Content-Type, which the API refuses on an empty body", async () => {
    respond(200, []);

    await untagItem("item-1", "tag-1");

    const init = fetchMock.mock.calls[0]![1];
    expect(init?.body).toBeUndefined();
    expect(new Headers(init?.headers).has("Content-Type")).toBe(false);
  });

  it("throws when the answer breaks the Tags contract", async () => {
    respond(200, [{ id: "tag-2", name: "learning" }]);

    await expect(untagItem("item-1", "tag-1")).rejects.toThrow();
  });

  it("throws the error envelope's message, code and status when the request fails", async () => {
    respond(404, { error: { code: "not_found", message: "Tag not found" } });

    await expect(untagItem("item-1", "tag-1")).rejects.toMatchObject({
      message: "Tag not found",
      code: "not_found",
      status: 404,
    });
  });
});

describe("failed calls", () => {
  it("expose the error envelope's code to the caller", async () => {
    respond(401, { error: { code: "unauthorized", message: "Sign in to see your Items" } });

    const error = await fetchItems().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe("unauthorized");
  });

  it("carry no code when the body isn't an error envelope", async () => {
    fetchMock.mockResolvedValue(new Response("Bad Gateway", { status: 502 }));

    const error = await fetchItems().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBeNull();
    expect((error as ApiError).message).toBe("Failed to load items");
  });
});

describe("a 401 without the error envelope", () => {
  // Better Auth's own endpoints (`/api/auth/*`) and a proxy in front of the API answer in their own shape.
  const bare401 = () => fetchMock.mockResolvedValue(new Response("Unauthorized", { status: 401 }));

  it("carries the unauthorized code, whichever call it comes from", async () => {
    for (const call of [
      () => fetchItems(),
      () => signOut(),
      () => startGoogleSignIn({ callbackURL: "http://localhost:3000/", errorCallbackURL: "x" }),
    ]) {
      bare401();
      const error = await call().catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).code).toBe("unauthorized");
    }
  });

  it("keeps the fallback message, not an invented one", async () => {
    bare401();

    await expect(signOut()).rejects.toThrow("Failed to sign out");
  });

  it("is the only bare failure that gets a code: a 403 or a 502 stays unclassified", async () => {
    for (const status of [403, 404, 500, 502]) {
      fetchMock.mockResolvedValue(new Response("nope", { status }));
      const error = await signOut().catch((e: unknown) => e);

      expect((error as ApiError).code).toBeNull();
    }
  });

  it("still lets an enveloped error keep its own code, even on a 401", async () => {
    respond(401, { error: { code: "forbidden", message: "Not yours" } });

    const error = await fetchItems().catch((e: unknown) => e);

    expect((error as ApiError).code).toBe("forbidden");
  });

  it("reads as signed out when /me answers 401 without an envelope", async () => {
    bare401();

    expect(await fetchCurrentUser()).toBeNull();
  });
});

describe("fetchCurrentUser", () => {
  it("returns the User for a valid Session", async () => {
    respond(200, me);

    expect(await fetchCurrentUser()).toEqual(me);
  });

  it("sends the Session cookie", async () => {
    respond(200, me);

    await fetchCurrentUser();

    const [, init] = fetchMock.mock.calls[0]!;
    expect(init?.credentials).toBe("include");
  });

  it("returns signed out when the API says unauthorized", async () => {
    respond(401, { error: { code: "unauthorized", message: "Sign in to continue" } });

    expect(await fetchCurrentUser()).toBeNull();
  });

  it("throws, rather than reporting signed out, for any other failure", async () => {
    respond(500, { error: { code: "internal", message: "Something went wrong" } });

    await expect(fetchCurrentUser()).rejects.toThrow("Something went wrong");
  });

  it("throws when a failure has no error envelope", async () => {
    fetchMock.mockResolvedValue(new Response("Bad Gateway", { status: 502 }));

    await expect(fetchCurrentUser()).rejects.toThrow("Failed to load the current User");
  });

  it("throws when the response breaks the Me contract", async () => {
    respond(200, { ...me, createdAt: "1 April 2026" });

    await expect(fetchCurrentUser()).rejects.toThrow();
  });
});

describe("startGoogleSignIn", () => {
  const input = {
    callbackURL: "http://localhost:3000/",
    errorCallbackURL: "http://localhost:3000/sign-in",
  };

  it("asks the API to start Google sign-in and returns Google's address", async () => {
    respond(200, { url: "https://accounts.google.com/o/oauth2/v2/auth?state=abc", redirect: true });

    expect(await startGoogleSignIn(input)).toBe(
      "https://accounts.google.com/o/oauth2/v2/auth?state=abc",
    );

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/\/api\/auth\/sign-in\/social$/);
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ provider: "google", ...input });
  });

  it("sends the cookie the API sets for its sign-in state", async () => {
    respond(200, { url: "https://accounts.google.com/o/oauth2/v2/auth", redirect: true });

    await startGoogleSignIn(input);

    const [, init] = fetchMock.mock.calls[0]!;
    expect(init?.credentials).toBe("include");
  });

  it("throws when the API refuses", async () => {
    fetchMock.mockResolvedValue(new Response("Forbidden", { status: 403 }));

    await expect(startGoogleSignIn(input)).rejects.toThrow("Failed to start sign-in");
  });

  it("throws when the answer has no Google address", async () => {
    respond(200, { redirect: true });

    await expect(startGoogleSignIn(input)).rejects.toThrow();
  });
});

describe("signOut", () => {
  it("asks the API to end the current Session, sending the Session cookie", async () => {
    respond(200, { success: true });

    await signOut();

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/\/api\/auth\/sign-out$/);
    expect(init?.method).toBe("POST");
    expect(init?.credentials).toBe("include");
  });

  it("throws an ApiError carrying the code when the API refuses", async () => {
    respond(500, { error: { code: "internal", message: "Something went wrong" } });

    const error = await signOut().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe("internal");
  });

  it("throws when the API can't be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(signOut()).rejects.toThrow();
  });
});
