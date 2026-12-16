import { enqueueJobs } from 'twenty-sdk/logic-function';

import { LINKEDIN_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinRemoveUnipileAccountJobPayload } from 'src/logic-functions/types/linkedin-remove-unipile-account-job-payload.type';

export const scheduleLinkedinUnipileAccountRemoval = async ({
  unipileAccountId,
  connectedAccountId,
  disconnectedAt,
  attempt = 0,
  delayMs,
}: LinkedinRemoveUnipileAccountJobPayload & {
  delayMs?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      LINKEDIN_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `linkedin-remove-unipile-account-${unipileAccountId}-${attempt}`,
        payload: {
          unipileAccountId,
          connectedAccountId,
          disconnectedAt,
          attempt,
        },
      },
    ],
    delayMs,
  });
};
