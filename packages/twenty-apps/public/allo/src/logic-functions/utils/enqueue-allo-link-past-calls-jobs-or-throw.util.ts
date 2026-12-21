import {
  enqueueJobs,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';

import {
  ALLO_LINK_PAST_CALLS_JOB_RETRY_LIMIT,
  ALLO_LINK_PAST_CALLS_PEOPLE_PER_JOB,
} from 'src/constants/allo-link-past-calls.constant';
import { ALLO_LINK_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { splitIntoChainedJobs } from 'src/logic-functions/utils/split-into-chained-jobs.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export type AlloLinkPastCallsJobPayload = {
  chainId: string;
  personIds: string[];
  attempt: number;
};

export const enqueueAlloLinkPastCallsJobsOrThrow = async ({
  delayMilliseconds,
  ...payload
}: AlloLinkPastCallsJobPayload & {
  delayMilliseconds?: number;
}): Promise<void> => {
  const jobs = splitIntoChainedJobs({
    jobName: 'allo-link-past-calls',
    chainId: payload.chainId,
    attempt: payload.attempt,
    recordIds: payload.personIds,
    recordsPerJob: ALLO_LINK_PAST_CALLS_PEOPLE_PER_JOB,
    buildPayload: ({ chainId, recordIds }) => ({
      ...payload,
      chainId,
      personIds: recordIds,
    }),
  });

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
