import { describe, expect, it } from "vitest";
import { ErrorResponseSchema, isApiKeyFailureCode } from "./index";

describe("ErrorResponseSchema", () => {
  it.each([
    "validation_failed",
    "unauthorized",
    "api_key_invalid",
    "api_key_expired",
    "forbidden",
    "not_found",
    "item_tag_limit",
    "user_tag_limit",
    "rate_limited",
    "internal",
  ])("accepts the %s code", (code) => {
    const body = { error: { code, message: "Something happened" } };

    expect(ErrorResponseSchema.parse(body)).toEqual(body);
  });

  it("carries optional details", () => {
    const body = {
      error: { code: "validation_failed", message: "Invalid input", details: [{ path: ["url"] }] },
    };

    expect(ErrorResponseSchema.parse(body)).toEqual(body);
  });

  it("rejects an unknown code", () => {
    const body = { error: { code: "teapot", message: "I'm a teapot" } };

    expect(ErrorResponseSchema.safeParse(body).success).toBe(false);
  });
});

describe("isApiKeyFailureCode", () => {
  it.each(["api_key_invalid", "api_key_expired"])("is true for %s", (code) => {
    expect(isApiKeyFailureCode(code)).toBe(true);
  });

  it.each(["unauthorized", "forbidden", "conflict", "rate_limited", "teapot"])(
    "is false for %s",
    (code) => {
      expect(isApiKeyFailureCode(code)).toBe(false);
    },
  );
});
