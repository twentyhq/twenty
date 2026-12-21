import { type EnqueueJobsInput } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_PUSH_JOB_LIMITER } from 'src/constants/allo-push.constant';

// A retry keeps its backoff unpaced: the platform refuses a delay and a limiter together
export const getAlloPushJobScheduling = ({
  delayMilliseconds,
  jobCount,
}: {
  delayMilliseconds?: number;
  jobCount: number;
}): Pick<EnqueueJobsInput, 'delayMs' | 'limiter'> => {
  if (isDefined(delayMilliseconds)) {
    return { delayMs: delayMilliseconds };
  }

  if (jobCount > 1) {
    return { limiter: ALLO_PUSH_JOB_LIMITER };
  }

  return {};
};
