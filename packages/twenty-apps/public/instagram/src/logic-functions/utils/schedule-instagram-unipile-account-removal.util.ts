import { isNonEmptyString } from '@sniptt/guards';
import { enqueueJobs } from 'twenty-sdk/logic-function';

import { INSTAGRAM_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type InstagramRemoveUnipileAccountJobPayload } from 'src/logic-functions/types/instagram-remove-unipile-account-job-payload.type';

export const scheduleInstagramUnipileAccountRemoval = async ({
  unipileAccountId,
  connectedAccountId,
  disconnectedAt,
  attempt = 0,
  delayMs,
}: InstagramRemoveUnipileAccountJobPayload & {
  delayMs?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      INSTAGRAM_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        // Finished jobs keep their id for a while, so each disconnect gets its own
        jobId: [
          'instagram-remove-unipile-account',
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
