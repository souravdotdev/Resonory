import type { FastifyRequest } from "fastify";
import { API_KEY_HEADER } from "@/infrastructure/auth/apiKeyHeader";

/** Whether the request carries an API key, which Better Auth then uses over any cookie. */
export function hasApiKey(request: FastifyRequest): boolean {
  const apiKey = request.headers[API_KEY_HEADER];
  return typeof apiKey === "string" && apiKey !== "";
}
