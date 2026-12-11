import type { Container } from "inversify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import {
  CreateApiKeyResponseSchema,
  ListApiKeysResponseSchema,
  RevokeApiKeyParamsSchema,
} from "@resonory/shared/schemas/auth";
import { TOKENS } from "@/di/tokens";
import type { ApiKeysController } from "@/interface/controllers/ApiKeysController";
import { sessionOnlyAuthMiddleware } from "@/interface/middleware/auth.middleware";

export interface ApiKeysRoutesOptions {
  container: Container;
}

/**
 * The routes that manage the User's API key (Auth ADR 0002). Only the web app's Session may call
 * them: a key can't mint, list or revoke keys, so a leaked one can't replace itself
 * (`sessionOnlyAuthMiddleware`, 403). The app-wide rate limit applies.
 *
 * - `GET /api-keys`: the User's key, with its expiry, never the secret.
 * - `POST /api-keys`: make the User's key and answer 201 with it in full, once; 409 when they
 *   already have one. The server sets its expiry and scope; the body is ignored.
 * - `DELETE /api-keys/:keyId`: revoke the key by deleting it, answering 204; 404 if it isn't theirs.
 */
export const apiKeysRoutes: FastifyPluginAsyncZod<ApiKeysRoutesOptions> = async (
  app,
  { container },
) => {
  // The container builds the controller; the route file never does.
  const apiKeysController = () => container.get<ApiKeysController>(TOKENS.ApiKeysController);

  app.get(
    "/api-keys",
    {
      preHandler: sessionOnlyAuthMiddleware(container),
      schema: { response: { 200: ListApiKeysResponseSchema } },
    },
    (request) => apiKeysController().list(request),
  );

  app.post(
    "/api-keys",
    {
      preHandler: sessionOnlyAuthMiddleware(container),
      schema: { response: { 201: CreateApiKeyResponseSchema } },
    },
    (request, reply) => apiKeysController().create(request, reply),
  );

  app.delete(
    "/api-keys/:keyId",
    {
      preHandler: sessionOnlyAuthMiddleware(container),
      schema: { params: RevokeApiKeyParamsSchema },
    },
    (request, reply) => apiKeysController().revoke(request, reply),
  );
};
