import {
  enqueueJobs,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';

import { ALLO_LINK_PAST_CALLS_JOB_RETRY_LIMIT } from 'src/constants/allo-link-past-calls-job-retry-limit.constant';
import { ALLO_LINK_PAST_CALLS_PEOPLE_PER_JOB } from 'src/constants/allo-link-past-calls-people-per-job.constant';
import { ALLO_LINK_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export type AlloLinkPastCallsJobPayload = {
  chainId: string;
  personIds: string[];
  attempt: number;
};

export const enqueueAlloLinkPastCallsJobsOrThrow = async ({
  chainId,
  personIds,
  attempt,
  delayMilliseconds,
}: AlloLinkPastCallsJobPayload & {
  delayMilliseconds?: number;
}): Promise<void> => {
  const jobs = [];

  for (
    let start = 0;
    start < personIds.length;
    start += ALLO_LINK_PAST_CALLS_PEOPLE_PER_JOB
  ) {
    const jobChainId = start === 0 ? chainId : `${chainId}-${start}`;

    jobs.push({
      // The attempt in the id keeps a retried job from scheduling a second chain
      jobId: `allo-link-past-calls-${jobChainId}-${attempt}`,
      payload: {
        chainId: jobChainId,
        personIds: personIds.slice(
          start,
          start + ALLO_LINK_PAST_CALLS_PEOPLE_PER_JOB,
        ),
        attempt,
      },
    });
  }

  try {
    await enqueueJobs({
      logicFunctionUniversalIdentifier:
        ALLO_LINK_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs,
      retryLimit: ALLO_LINK_PAST_CALLS_JOB_RETRY_LIMIT,
      delayMs: delayMilliseconds,
    });
  } catch (error) {
    throw new RetryableLogicFunctionError(
      `[allo] Could not schedule the linking of past calls: ${toErrorMessage(error)}`,
    );
  }
};
