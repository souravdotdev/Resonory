import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { apiKey } from "@better-auth/api-key";
import { accounts, apiKeys, sessions, users, verifications } from "@resonory/db/schema";
import type { Database } from "@/infrastructure/database/Database";
import { API_KEY_HEADER } from "./apiKeyHeader";
import { createSignInHook, type AdmitSignIn } from "./signInHook";

// The endpoints that start a Google authorization, where a caller could otherwise
// append its own `scopes` to the ones configured below.
const AUTHORIZATION_PATHS = new Set(["/sign-in/social", "/link-social"]);

// The plugin counts a key's lifetime in seconds.
const KEY_LIFETIME_SECONDS = 365 * 24 * 60 * 60;

export interface AuthConfig {
  /** Signs Sessions and encrypts OAuth tokens; at least 32 characters. */
  secret: string;
  /** The API's public URL, which serves `/api/auth/*`. */
  baseURL: string;
  /** The web app's origin, the only one trusted to start a sign-in. */
  webOrigin: string;
  google: { clientId: string; clientSecret: string };
  /** The parent domain shared by web and API in production; unset locally. */
  cookieDomain?: string;
}

export interface AuthDeps {
  /** What the sign-in hook runs: the API's sign-in rules (`AdmitSignInUseCase`). */
  admitSignIn: AdmitSignIn;
}

/**
 * Builds the Better Auth instance: Google sign-in only, over the Auth tables.
 * Every Better Auth detail (model names, the avatar column, id generation,
 * cookies, the sign-in hook) stays in here; the rest of the code sees the domain User.
 */
export function createAuth(db: Database, config: AuthConfig, deps: AuthDeps) {
  return betterAuth({
    appName: "Resonory",
    secret: config.secret,
    baseURL: config.baseURL,
    trustedOrigins: [config.webOrigin],
    database: drizzleAdapter(db, {
      provider: "pg",
      // Better Auth's model names mapped to our plural tables. Its `image` field
      // is the `users` table's `image` key, stored in the `profile_img` column.
      // "apikey" is the `@better-auth/api-key` plugin's own model name.
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        apikey: apiKeys,
      },
    }),
    user: {
      additionalFields: {
        // The soft-delete marker (Auth ADR 0001), read with every Session so a deleted
        // User's Sessions can be refused. Never set through Better Auth's API.
        deletedAt: { type: "date", required: false, input: false },
      },
    },
    socialProviders: {
      google: {
        clientId: config.google.clientId,
        clientSecret: config.google.clientSecret,
        // Identity only: never Gmail, Drive or Calendar.
        disableDefaultScope: true,
        scope: ["openid", "email", "profile"],
        // Not `overrideUserInfoOnSignIn`: it would also overwrite the email (spec #12).
        // The sign-in hook below refreshes only the Display name and avatar.
      },
    },
    hooks: {
      // Better Auth adds any `scopes` in the request body to the configured ones,
      // so without this a caller could ask Google for Gmail or Drive access.
      before: createAuthMiddleware(async (ctx) => {
        if (AUTHORIZATION_PATHS.has(ctx.path) && ctx.body?.scopes !== undefined) {
          throw new APIError("BAD_REQUEST", { message: "Only identity scopes can be requested" });
        }
      }),
    },
    databaseHooks: {
      // The sign-in rules: refuse, restore, and refresh the profile (Auth ADR 0001).
      session: { create: { before: createSignInHook(deps.admitSignIn) } },
    },
    account: {
      // Sign-in identities' Google tokens are encrypted at rest.
      encryptOAuthTokens: true,
      // Better Auth's default, pinned: each sign-in stores Google's fresh ID token on
      // the Sign-in identity before the Session is created, and the sign-in hook reads
      // the profile from it. Turning this off would refresh from a stale token.
      updateAccountOnSignIn: true,
    },
    session: {
      // Default 7-day lifetime. No cookie cache: every request checks the
      // `sessions` table, so a revoked Session stops working immediately (Auth ADR 0001).
      cookieCache: { enabled: false },
    },
    advanced: {
      // With Postgres, "uuid" leaves the id to the column's gen_random_uuid() default.
      database: { generateId: "uuid" },
      // Shares the Session cookie between app.<domain> and api.<domain> (ADR 0003).
      crossSubDomainCookies: config.cookieDomain
        ? { enabled: true, domain: config.cookieDomain }
        : undefined,
    },
    plugins: [
      // A key is only ever created by an explicit call to its create endpoint
      // (never auto-issued at sign-up/sign-in); `enableSessionForAPIKeys` makes
      // `getSession({ headers })` — the one call `BetterAuthSessionProvider`
      // already uses — transparently resolve a valid `x-api-key` header the
      // same way it resolves the Session cookie, with no separate code path
      // (spec #143/#144). A leaked key then fully impersonates its User, same
      // severity as a leaked Session cookie — accepted, per the plugin's own
      // docs, since the key is meant to be a long-lived personal credential.
      apiKey({
        enableSessionForAPIKeys: true,
        // Prepended to every generated key's raw value (plugin concatenates
        // with no separator of its own — `resk_` includes it), so a key is
        // recognizable at a glance (`resk_...`) the way GitHub's `ghp_` or
        // Stripe's `sk_` are. Never applied retroactively to existing keys.
        defaultPrefix: "resk_",
        // Explicit, not the plugin's default, and shared with the web-Session-only
        // guard, which refuses requests carrying it. No customAPIKeyGetter: keys
        // come from this header only, or the guard would stop seeing them.
        apiKeyHeaders: API_KEY_HEADER,
        // The plugin limits each key to 10 requests a day unless told otherwise, which
        // would silently cap the extension. Our route limiter is the only one.
        rateLimit: { enabled: false },
        // Every key expires a year after it is made, and the caller cannot pick another
        // date. The plugin only enforces this where it verifies the key itself.
        keyExpiration: { defaultExpiresIn: KEY_LIFETIME_SECONDS, disableCustomExpiresTime: true },
        // A key can only create Items; authMiddleware refuses a key on any route that names no scope for it.
        permissions: { defaultPermissions: { items: ["create"] } },
      }),
    ],
  });
}

/** The Better Auth instance the container binds to `TOKENS.Auth`. */
export type Auth = ReturnType<typeof createAuth>;
