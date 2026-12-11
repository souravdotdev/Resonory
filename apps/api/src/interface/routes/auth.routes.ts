import type { FastifyPluginAsync } from "fastify";
import type { Container } from "inversify";
import { TOKENS } from "@/di/tokens";
import { ForbiddenError } from "@/domain/errors";
import { hasApiKey } from "@/interface/http/hasApiKey";
import { toWebHeaders } from "@/interface/http/toWebHeaders";

/** The one thing these routes need from Better Auth: its web-standard request handler. */
export interface AuthRequestHandler {
  handler(request: Request): Promise<Response>;
}

export interface AuthRoutesOptions {
  container: Container;
}

/**
 * Whether a path is one of the auth library's own API-key endpoints (`/api/auth/api-key/*`).
 * The path is normalized the way the library might route it (dot segments resolved, percent-escapes
 * decoded, repeated slashes collapsed, case ignored), so no spelling slips through.
 */
function isApiKeyEndpoint(url: URL): boolean {
  let path = url.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    // An undecodable path can't be routed to a key endpoint by decoding; judge it as it is.
  }
  const normalized = new URL(path.replace(/\/{2,}/g, "/"), "http://localhost").pathname
    .replace(/\/{2,}/g, "/")
    .toLowerCase();
  return normalized === "/api/auth/api-key" || normalized.startsWith("/api/auth/api-key/");
}

/**
 * Mounts Better Auth under `/api/auth/*` (sign-in, the OAuth callback,
 * get-session, sign-out): Fastify's request goes in as a web `Request`, and
 * Better Auth's `Response` comes back out unchanged.
 *
 * Better Auth's own `/api/auth/api-key/*` endpoints are refused with 404: keys are managed only
 * through `/api-keys`. Any request carrying an API key is refused with 403: the key's Session
 * is for saving Items, not for these routes.
 *
 * Register it before other routes, after `@fastify/rate-limit`: these routes
 * replace the app-wide limit with a stricter 30 a minute.
 */
export const authRoutes: FastifyPluginAsync<AuthRoutesOptions> = async (app, { container }) => {
  const auth = container.get<AuthRequestHandler>(TOKENS.Auth);

  // Better Auth parses bodies itself, so they pass through as raw bytes, whatever
  // their content type and even when empty. Scoped to this plugin's routes.
  app.removeAllContentTypeParsers();
  app.addContentTypeParser("*", { parseAs: "buffer" }, (_request, body, done) => done(null, body));

  app.route({
    method: ["GET", "POST"],
    url: "/api/auth/*",
    config: { rateLimit: { max: 30, timeWindow: "1 minute" } },
    async handler(request, reply) {
      const url = new URL(request.url, `${request.protocol}://${request.host}`);
      // The API's own /api-keys routes own the key rules (Auth ADR 0002); the library's would bypass
      // them. It answers like a route that doesn't exist (error middleware: 404 not_found).
      if (isApiKeyEndpoint(url)) {
        throw Object.assign(new Error("Better Auth's API-key endpoints are not exposed"), {
          statusCode: 404,
        });
      }
      // enableSessionForAPIKeys makes Better Auth build a Session from x-api-key on any endpoint, so a
      // key would read or change its User here though GET /me refuses it. Keys belong on /items only.
      if (hasApiKey(request)) {
        throw new ForbiddenError(`${request.method} ${url.pathname} takes only a web Session`);
      }
      const response = await auth.handler(
        new Request(url, {
          method: request.method,
          headers: toWebHeaders(request.headers),
          body:
            request.body instanceof Buffer && request.body.length > 0 ? request.body : undefined,
        }),
      );

      reply.status(response.status);
      response.headers.forEach((value, name) => {
        if (name !== "set-cookie") reply.header(name, value);
      });
      // Headers joins repeated set-cookie values into one string; send each cookie on its own.
      const cookies = response.headers.getSetCookie();
      if (cookies.length > 0) reply.header("set-cookie", cookies);

      return response.body === null ? reply.send() : reply.send(await response.text());
    },
  });
};
