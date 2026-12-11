import type { FastifyReply, FastifyRequest } from "fastify";
import { inject, injectable } from "inversify";
import type { RevokeApiKeyParams } from "@resonory/shared/schemas/auth";
import type { CreatedApiKeyOutput, ListApiKeysOutput } from "@/application/dto/auth/ApiKeyOutput";
import type { CreateApiKeyUseCase } from "@/application/use-cases/auth/CreateApiKeyUseCase";
import type { ListApiKeysUseCase } from "@/application/use-cases/auth/ListApiKeysUseCase";
import type { RevokeApiKeyUseCase } from "@/application/use-cases/auth/RevokeApiKeyUseCase";
import { TOKENS } from "@/di/tokens";
import { signedInUser } from "@/interface/middleware/auth.middleware";

/**
 * HTTP work only for the `/api-keys` routes: `list` returns the User's key, `create` makes it
 * (answering 201 with the full key, once) and `revoke` deletes it (an empty 204). The User always
 * comes from the guard, never from the request.
 */
@injectable()
export class ApiKeysController {
  constructor(
    @inject(TOKENS.ListApiKeysUseCase) private readonly listApiKeysUseCase: ListApiKeysUseCase,
    @inject(TOKENS.CreateApiKeyUseCase) private readonly createApiKeyUseCase: CreateApiKeyUseCase,
    @inject(TOKENS.RevokeApiKeyUseCase) private readonly revokeApiKeyUseCase: RevokeApiKeyUseCase,
  ) {}

  list = async (request: FastifyRequest): Promise<ListApiKeysOutput> =>
    this.listApiKeysUseCase.execute({ userId: signedInUser(request).id });

  create = async (request: FastifyRequest, reply: FastifyReply): Promise<CreatedApiKeyOutput> => {
    const created = await this.createApiKeyUseCase.execute({ userId: signedInUser(request).id });
    reply.code(201);
    return created;
  };

  revoke = async (
    request: FastifyRequest<{ Params: RevokeApiKeyParams }>,
    reply: FastifyReply,
  ): Promise<void> => {
    await this.revokeApiKeyUseCase.execute({
      userId: signedInUser(request).id,
      keyId: request.params.keyId,
    });
    reply.code(204);
  };
}
