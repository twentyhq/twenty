import { type EnqueueJobsInput } from 'twenty-sdk/logic-function';

import { MILLISECONDS_PER_MINUTE } from 'src/logic-functions/constants/milliseconds-per-minute';
import { SCHEDULED_RECALL_BOT_CANCELLATIONS_PER_MINUTE } from 'src/logic-functions/constants/scheduled-recall-bot-cancellation';

export const SCHEDULED_RECALL_BOT_CANCELLATION_JOB_LIMITER: NonNullable<
  EnqueueJobsInput['limiter']
> = {
  max: SCHEDULED_RECALL_BOT_CANCELLATIONS_PER_MINUTE,
  durationMs: MILLISECONDS_PER_MINUTE,
};
