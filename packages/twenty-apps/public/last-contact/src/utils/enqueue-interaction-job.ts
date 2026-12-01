import { enqueueJobs } from 'twenty-sdk/logic-function';

import {
  INTERACTION_JOB_LIMITER,
  INTERACTION_JOB_RETRY_LIMIT,
} from 'src/constants/interaction-jobs';
import { executeWithRetry } from 'src/utils/execute-with-retry';

export const enqueueInteractionJob = async <TLink extends object>({
  logicFunctionUniversalIdentifier,
  links,
}: {
  logicFunctionUniversalIdentifier: string;
  links: TLink[];
}): Promise<void> => {
  if (links.length === 0) {
    return;
  }

  await executeWithRetry(() =>
    enqueueJobs({
      logicFunctionUniversalIdentifier,
      jobs: [{ payload: { links } }],
      limiter: INTERACTION_JOB_LIMITER,
      retryLimit: INTERACTION_JOB_RETRY_LIMIT,
    }),
  );
};
