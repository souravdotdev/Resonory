import { Worker, type ConnectionOptions } from "bullmq";
import type { Container } from "inversify";
import { ITEM_EMBEDDING_QUEUE } from "@resonory/shared/schemas/queue";
import type { WorkerLimits } from "@/infrastructure/queue/workerLimitsEnv";
import { handleFailedJob, type FailedJob } from "@/interface/onJobFailed";
import { workerOptions } from "@/interface/workerOptions";
import { embedItem } from "@/interface/processors/embedItem.processor";
import { embedItemFailed } from "@/interface/processors/embedItemFailed.processor";

/**
 * The embedding worker's `failed` handler (`handleFailedJob`). Once no attempt is
 * left, `embedItemFailed` only logs it: the Item stays Ready, without new Embeddings.
 */
function onItemEmbeddingJobFailed(
  container: Container,
  job: FailedJob | undefined,
  error: Error,
): Promise<void> {
  return handleFailedJob(container, ITEM_EMBEDDING_QUEUE, job, error, {
    run: (failed) => embedItemFailed(container, failed.data),
    errorMessage: "couldn't log that embedding gave up",
  });
}

/**
 * The BullMQ worker that consumes the Item embedding queue (options: `workerOptions`).
 * It carries Embed Item jobs only, so there is no job-name switch.
 * Their payload is only ids, so a finished job needs no slimming.
 */
export function createItemEmbeddingWorker(
  container: Container,
  connection: ConnectionOptions,
  limits: WorkerLimits,
): Worker {
  const worker = new Worker(
    ITEM_EMBEDDING_QUEUE,
    (job) => embedItem(container, job.data),
    workerOptions(connection, limits),
  );
  worker.on("failed", (job, error) => void onItemEmbeddingJobFailed(container, job, error));
  return worker;
}
