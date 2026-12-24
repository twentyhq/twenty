import {
  enqueueJobs,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';

import { FIREFLIES_JOB_RETRY_LIMIT } from 'src/logic-functions/constants/fireflies-job-retry-limit.constant';
import { FIREFLIES_MAX_JOB_DELAY_MILLISECONDS } from 'src/logic-functions/constants/fireflies-max-job-delay-milliseconds.constant';

export const requeueRateLimitedFirefliesJobOrThrow = async ({
  logicFunctionUniversalIdentifier,
  payload,
  requeueAttempt,
  maxRequeueAttempts,
  retryAfterMilliseconds,
}: {
  logicFunctionUniversalIdentifier: string;
  payload: Record<string, unknown>;
  requeueAttempt: number;
  maxRequeueAttempts: number;
  retryAfterMilliseconds: number;
}): Promise<void> => {
  if (requeueAttempt >= maxRequeueAttempts) {
    throw new Error(
      `Fireflies is still rate limiting this job after ${requeueAttempt} requeues`,
    );
  }

  try {
    const { enqueued } = await enqueueJobs({
      logicFunctionUniversalIdentifier,
      jobs: [{ payload: { ...payload, requeueAttempt: requeueAttempt + 1 } }],
      retryLimit: FIREFLIES_JOB_RETRY_LIMIT,
      delayMs: Math.min(
        retryAfterMilliseconds,
        FIREFLIES_MAX_JOB_DELAY_MILLISECONDS,
      ),
    });

    if (!enqueued) {
      throw new Error('the job queue refused the job');
    }
  } catch (error) {
    throw Object.assign(
      new RetryableLogicFunctionError(
        'Failed to requeue a rate limited Fireflies job',
      ),
      { cause: error },
    );
  }
};
