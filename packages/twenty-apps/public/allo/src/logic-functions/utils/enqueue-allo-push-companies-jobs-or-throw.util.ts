import {
  enqueueJobs,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';

import {
  ALLO_PUSH_JOB_RETRY_LIMIT,
  ALLO_PUSH_RECORDS_PER_JOB,
} from 'src/constants/allo-push.constant';
import { ALLO_PUSH_COMPANIES_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { getAlloPushJobScheduling } from 'src/logic-functions/utils/get-allo-push-job-scheduling.util';
import { splitIntoChainedJobs } from 'src/logic-functions/utils/split-into-chained-jobs.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export type AlloPushCompaniesJobPayload = {
  chainId: string;
  connectedAccountId: string;
  companyIds: string[];
  attempt: number;
};

export const enqueueAlloPushCompaniesJobsOrThrow = async ({
  delayMilliseconds,
  ...payload
}: AlloPushCompaniesJobPayload & {
  delayMilliseconds?: number;
}): Promise<void> => {
  const jobs = splitIntoChainedJobs({
    jobName: 'allo-push-companies',
    chainId: payload.chainId,
    attempt: payload.attempt,
    recordIds: payload.companyIds,
    recordsPerJob: ALLO_PUSH_RECORDS_PER_JOB,
    buildPayload: ({ chainId, recordIds }) => ({
      ...payload,
      chainId,
      companyIds: recordIds,
    }),
  });

  try {
    await enqueueJobs({
      logicFunctionUniversalIdentifier:
        ALLO_PUSH_COMPANIES_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs,
      retryLimit: ALLO_PUSH_JOB_RETRY_LIMIT,
      ...getAlloPushJobScheduling({
        delayMilliseconds,
        jobCount: jobs.length,
      }),
    });
  } catch (error) {
    throw new RetryableLogicFunctionError(
      `[allo] Could not schedule the push of companies to Allo: ${toErrorMessage(error)}`,
    );
  }
};
