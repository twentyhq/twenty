import {
  enqueueJobs,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';

import {
  ALLO_PUSH_JOB_RETRY_LIMIT,
  ALLO_PUSH_RECORDS_PER_JOB,
} from 'src/constants/allo-push.constant';
import { ALLO_PUSH_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { getAlloPushJobScheduling } from 'src/logic-functions/utils/get-allo-push-job-scheduling.util';
import { splitIntoChainedJobs } from 'src/logic-functions/utils/split-into-chained-jobs.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export type AlloPushPeopleJobPayload = {
  chainId: string;
  connectedAccountId: string;
  personIds: string[];
  attempt: number;
  // Ids a failed attempt got from Allo but could not save in Twenty
  unsavedAlloContactIdByPersonId?: Record<string, string>;
};

export const enqueueAlloPushPeopleJobsOrThrow = async ({
  delayMilliseconds,
  ...payload
}: AlloPushPeopleJobPayload & {
  delayMilliseconds?: number;
}): Promise<void> => {
  const jobs = splitIntoChainedJobs({
    jobName: 'allo-push-people',
    chainId: payload.chainId,
    attempt: payload.attempt,
    recordIds: payload.personIds,
    recordsPerJob: ALLO_PUSH_RECORDS_PER_JOB,
    buildPayload: ({ chainId, recordIds }) => ({
      ...payload,
      chainId,
      personIds: recordIds,
    }),
  });

  try {
    await enqueueJobs({
      logicFunctionUniversalIdentifier:
        ALLO_PUSH_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs,
      retryLimit: ALLO_PUSH_JOB_RETRY_LIMIT,
      ...getAlloPushJobScheduling({
        delayMilliseconds,
        jobCount: jobs.length,
      }),
    });
  } catch (error) {
    throw new RetryableLogicFunctionError(
      `[allo] Could not schedule the push of people to Allo: ${toErrorMessage(error)}`,
    );
  }
};
