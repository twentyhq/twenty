import { type EnqueueJobsInput } from 'twenty-sdk/logic-function';

import { MILLISECONDS_PER_MINUTE } from 'src/logic-functions/constants/milliseconds-per-minute';
import { RECALL_RECOVERY_CALLS_PER_MINUTE } from 'src/logic-functions/constants/recall-recovery-calls-per-minute';

// Each recovery import scope job and each reconciliation job makes at most one GET /bot call before retries.
export const RECALL_RECOVERY_JOB_LIMITER: NonNullable<
  EnqueueJobsInput['limiter']
> = {
  max: RECALL_RECOVERY_CALLS_PER_MINUTE,
  durationMs: MILLISECONDS_PER_MINUTE,
};
