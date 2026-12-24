import { type EnqueueJobsInput } from 'twenty-sdk/logic-function';

export const FIREFLIES_BACKFILL_BATCH_LIMITER: NonNullable<
  EnqueueJobsInput['limiter']
> = { max: 1, durationMs: 60_000 };
