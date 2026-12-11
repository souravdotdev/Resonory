import type { FastifyRequest, preHandlerAsyncHookHandler } from "fastify";
import type { Container } from "inversify";
import type { RequireApiKeyScopeUseCase } from "@/application/use-cases/auth/RequireApiKeyScopeUseCase";
import type { ResolveSignedInUserUseCase } from "@/application/use-cases/auth/ResolveSignedInUserUseCase";
import { TOKENS } from "@/di/tokens";
import type { User } from "@/domain/entities/User";
import { ForbiddenError } from "@/domain/errors";
import type { ApiKeyScope } from "@/domain/rules/apiKeyScope";
import { hasApiKey } from "@/interface/http/hasApiKey";
import { toWebHeaders } from "@/interface/http/toWebHeaders";

declare module "fastify" {
  interface FastifyRequest {
    /** Set by `authMiddleware`; read it through `signedInUser(request)`. */
    user?: User;
    /** Set by `authMiddleware`: the API key that signed the request in, null for a Session cookie. */
    apiKeyId?: string | null;
  }
}

export interface AuthMiddlewareOptions {
  /**
   * The one thing an API key may do on this route (`CREATE_ITEMS`). Without it the route takes only
   * the web app's Session: a request authenticated by an API key is refused.
   */
  apiKeyScope?: ApiKeyScope;
}

/**
 * The guard every protected route uses, as its `preHandler`: it runs
 * `ResolveSignedInUserUseCase`, whose `UnauthorizedError` (no valid Session, or a
 * deleted User) the error middleware sends as 401 `unauthorized`. Otherwise the
 * route reads the domain User with `signedInUser(request)`. Identity always
 * comes from here, never from the request body.
 *
 * Better Auth turns a valid `x-api-key` into a Session just like a cookie, so the guard is also
 * where a route says whether a key may use it, and a route is closed to keys unless it opts in:
 * with no `apiKeyScope` a request authenticated by a key is refused with `ForbiddenError` (403
 * `forbidden`); with one, the key must hold that scope, or it is refused the same way. A Session
 * cookie is never asked for a scope. A missing or invalid key still gets the 401 first, since that
 * request has no Session at all.
 */
export function authMiddleware(
  container: Container,
  { apiKeyScope }: AuthMiddlewareOptions = {},
): preHandlerAsyncHookHandler {
  return async (request) => {
    const resolveSignedInUser = container.get<ResolveSignedInUserUseCase>(
      TOKENS.ResolveSignedInUserUseCase,
    );
    const { user, apiKeyId } = await resolveSignedInUser.execute({
      headers: toWebHeaders(request.headers),
    });
    request.user = user;
    request.apiKeyId = apiKeyId;

    // Better Auth's api-key plugin reads keys only from API_KEY_HEADER (createAuth sets it, and
    // createAuth.test.ts fails if that changes), and uses the key over any Session cookie sent alongside.
    if (!hasApiKey(request)) return;
    if (apiKeyScope === undefined) {
      throw new ForbiddenError(
        `${request.method} ${request.routeOptions.url} takes only a web Session`,
      );
    }
    await container
      .get<RequireApiKeyScopeUseCase>(TOKENS.RequireApiKeyScopeUseCase)
      .execute({ apiKeyId: apiKeyId ?? null, scope: apiKeyScope });
  };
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
