/** Which Ready Item a follow-up job is for, and whose: only the ids, never captured content. */
export interface FollowUpRequest {
  itemId: string;
  userId: string;
}

/** Hands the worker's follow-up work back to the queues. The queue adapter implements it. */
export interface IQueueProvider {
  /** Enqueues a Tag Item job, which runs the Item's AI tagging. */
  enqueueTagItem(request: FollowUpRequest): Promise<void>;
  /** Enqueues an Embed Item job, which makes the Item's Embeddings. */
  enqueueEmbedItem(request: FollowUpRequest): Promise<void>;
}
