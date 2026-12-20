import {
  enqueueJobs,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';

import {
  ALLO_PUSH_PEOPLE_JOB_RETRY_LIMIT,
  ALLO_PUSH_PEOPLE_PER_JOB,
} from 'src/constants/allo-push-people.constant';
import { ALLO_PUSH_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { splitIntoChainedPersonJobs } from 'src/logic-functions/utils/split-into-chained-person-jobs.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export type AlloPushPeopleJobPayload = {
  chainId: string;
  connectedAccountId: string;
  personIds: string[];
  attempt: number;
};

export const enqueueAlloPushPeopleJobsOrThrow = async ({
  delayMilliseconds,
  ...payload
}: AlloPushPeopleJobPayload & {
  delayMilliseconds?: number;
}): Promise<void> => {
  const jobs = splitIntoChainedPersonJobs({
    jobName: 'allo-push-people',
    peoplePerJob: ALLO_PUSH_PEOPLE_PER_JOB,
    payload,
  });

  try {
    await enqueueJobs({
      logicFunctionUniversalIdentifier:
        ALLO_PUSH_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs,
      retryLimit: ALLO_PUSH_PEOPLE_JOB_RETRY_LIMIT,
      delayMs: delayMilliseconds,
    });
  } catch (error) {
    throw new RetryableLogicFunctionError(
      `[allo] Could not schedule the push of people to Allo: ${toErrorMessage(error)}`,
    );
  }
};
