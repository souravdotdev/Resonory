/**
 * Embeds texts with the one model every Embedding comes from. The
 * OpenAI-compatible adapter implements it. It answers one vector per text, in
 * the order given. Any failure (unreachable, rate-limited, the wrong number of
 * vectors or one of the wrong length) throws, so the job is retried.
 */
export interface IEmbedder {
  embed(texts: string[]): Promise<number[][]>;
}
