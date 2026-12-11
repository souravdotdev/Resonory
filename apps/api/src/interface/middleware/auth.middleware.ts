import type { FastifyRequest, preHandlerAsyncHookHandler } from "fastify";
import type { Container } from "inversify";
import type { RequireApiKeyScopeUseCase } from "@/application/use-cases/auth/RequireApiKeyScopeUseCase";
import type { ResolveSignedInUserUseCase } from "@/application/use-cases/auth/ResolveSignedInUserUseCase";
import { TOKENS } from "@/di/tokens";
import type { User } from "@/domain/entities/User";
import { ForbiddenError } from "@/domain/errors";
import type { ApiKeyScope } from "@/domain/rules/apiKeyScope";
import { API_KEY_HEADER } from "@/infrastructure/auth/apiKeyHeader";
import { toWebHeaders } from "@/interface/http/toWebHeaders";

declare module "fastify" {
  interface FastifyRequest {
    /** Set by `authMiddleware`; read it through `signedInUser(request)`. */
    user?: User;
    /** Set by `authMiddleware`: the API key that signed the request in, null for a Session cookie. */
    apiKeyId?: string | null;
  }
}

/**
 * The guard every protected route uses, as its `preHandler`: it runs
 * `ResolveSignedInUserUseCase`, whose `UnauthorizedError` (no valid Session, or a
 * deleted User) the error middleware sends as 401 `unauthorized`. Otherwise the
 * route reads the domain User with `signedInUser(request)`. Identity always
 * comes from here, never from the request body.
 */
export function authMiddleware(container: Container): preHandlerAsyncHookHandler {
  return async (request) => {
    const resolveSignedInUser = container.get<ResolveSignedInUserUseCase>(
      TOKENS.ResolveSignedInUserUseCase,
    );
    const { user, apiKeyId } = await resolveSignedInUser.execute({
      headers: toWebHeaders(request.headers),
    });
    request.user = user;
    request.apiKeyId = apiKeyId;
  };
}

/**
 * `authMiddleware` for the routes only the web app may call (the Tag routes):
 * it runs the same guard, then refuses a request authenticated by an API key
 * (the extension's `x-api-key`, which Better Auth turns into a Session just like
 * a cookie) with `ForbiddenError`, sent as 403 `forbidden`. A missing or invalid
 * key still gets the guard's 401 first, since that request has no Session at all.
 */
export function sessionOnlyAuthMiddleware(container: Container): preHandlerAsyncHookHandler {
  const auth = authMiddleware(container);
  return async function (request, reply) {
    await auth.call(this, request, reply);
    // Better Auth's api-key plugin reads keys only from API_KEY_HEADER (createAuth
    // sets it, and createAuth.test.ts fails if that changes), and uses the key
    // over any Session cookie sent alongside it.
    if (hasApiKey(request)) {
      throw new ForbiddenError(
        `${request.method} ${request.routeOptions.url} takes only a web Session`,
      );
    }
  };
}

/**
 * Lets an API key through only if it may do `scope` (`CREATE_ITEMS`); a key without it
 * is refused with `ForbiddenError`, sent as 403 `forbidden`. A Session-cookie request is
 * not asked for a scope. Put it after `authMiddleware` in the route's `preHandler` list, so
 * a missing or invalid key gets that guard's 401 first. A route that lists only
 * `authMiddleware` accepts any valid key, and one that uses `sessionOnlyAuthMiddleware`
 * refuses every key: an allow-list, so a route is closed to keys unless it asks for a scope.
 */
export function requireKeyScope(
  container: Container,
  scope: ApiKeyScope,
): preHandlerAsyncHookHandler {
  return async (request) => {
    signedInUser(request); // fails if `authMiddleware` has not run, so the key id below is its answer
    if (!hasApiKey(request)) return;
    await container
      .get<RequireApiKeyScopeUseCase>(TOKENS.RequireApiKeyScopeUseCase)
      .execute({ apiKeyId: request.apiKeyId ?? null, scope });
  };
}

/** Whether the request carries an API key, which Better Auth then uses over any cookie. */
function hasApiKey(request: FastifyRequest): boolean {
  const apiKey = request.headers[API_KEY_HEADER];
  return typeof apiKey === "string" && apiKey !== "";
}

/** The User `authMiddleware` attached. Calling it on a route without the guard is a bug. */
export function signedInUser(request: FastifyRequest): User {
  if (request.user === undefined) {
    throw new Error(
      `${request.method} ${request.routeOptions.url} reads the User without authMiddleware`,
    );
  }
  return request.user;
}
