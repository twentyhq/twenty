import { isNonEmptyString } from '@sniptt/guards';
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
        // Finished jobs keep their id for a while, so each disconnect gets its own
        jobId: [
          'linkedin-remove-unipile-account',
          unipileAccountId,
          ...(isNonEmptyString(disconnectedAt)
            ? [Date.parse(disconnectedAt)]
            : []),
          attempt,
        ].join('-'),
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
