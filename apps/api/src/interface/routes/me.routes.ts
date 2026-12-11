import type { Container } from "inversify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { MeResponseSchema } from "@resonory/shared/schemas/auth";
import { TOKENS } from "@/di/tokens";
import type { MeController } from "@/interface/controllers/MeController";
import { sessionOnlyAuthMiddleware } from "@/interface/middleware/auth.middleware";

export interface MeRoutesOptions {
  container: Container;
}

/** `GET /me`: who the signed-in User is. The web app uses it for the header and server-side checks.
 * An API key is refused with 403: a key may only create Items. */
export const meRoutes: FastifyPluginAsyncZod<MeRoutesOptions> = async (app, { container }) => {
  // The container builds the controller; the route file never does.
  const meController = () => container.get<MeController>(TOKENS.MeController);

  app.get(
    "/me",
    {
      preHandler: sessionOnlyAuthMiddleware(container),
      schema: { response: { 200: MeResponseSchema } },
    },
    (request) => meController().getMe(request),
  );
};
