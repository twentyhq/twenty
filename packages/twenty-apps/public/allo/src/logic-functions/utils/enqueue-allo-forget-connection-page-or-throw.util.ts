import { enqueueJobs } from 'twenty-sdk/logic-function';

import { ALLO_FORGET_CONNECTION_JOB_RETRY_LIMIT } from 'src/constants/allo-forget-connection.constant';
import { ALLO_FORGET_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export type AlloForgottenObjectName = 'people' | 'companies';

export type AlloForgetConnectionPage = {
  connectedAccountId: string;
  // Job ids are kept for days, so each disconnect starts its own chain
  runId: string;
  objectName: AlloForgottenObjectName;
  page: number;
  after?: string;
};

export const enqueueAlloForgetConnectionPageOrThrow = async ({
  delayMilliseconds,
  ...forgetConnectionPage
}: AlloForgetConnectionPage & {
  delayMilliseconds?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      ALLO_FORGET_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    retryLimit: ALLO_FORGET_CONNECTION_JOB_RETRY_LIMIT,
    delayMs: delayMilliseconds,
    jobs: [
      {
        payload: forgetConnectionPage,
        jobId: `allo-forget-connection-${forgetConnectionPage.runId}-${forgetConnectionPage.objectName}-${forgetConnectionPage.page}`,
      },
    ],
  });
};
