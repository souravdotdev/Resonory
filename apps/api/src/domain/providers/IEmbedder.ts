/**
 * Embeds a User's search with the one model every Embedding comes from, so the
 * two can be compared. The OpenAI-compatible adapter implements it. Any failure
 * (unreachable, too slow, rate-limited, an unusable answer) is an `EmbedderError`,
 * which never carries the text.
 */
export interface IEmbedder {
  embed(text: string): Promise<number[]>;
}
