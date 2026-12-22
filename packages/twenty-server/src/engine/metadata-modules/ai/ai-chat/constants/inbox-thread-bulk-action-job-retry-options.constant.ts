import { type QueueJobOptions } from 'src/engine/core-modules/message-queue/drivers/interfaces/job-options.interface';

export const INBOX_THREAD_BULK_ACTION_JOB_RETRY_OPTIONS = {
  retryLimit: 3,
  backoff: { strategy: 'exponential', initialDelayMilliseconds: 1_000 },
} as const satisfies Pick<QueueJobOptions, 'retryLimit' | 'backoff'>;
