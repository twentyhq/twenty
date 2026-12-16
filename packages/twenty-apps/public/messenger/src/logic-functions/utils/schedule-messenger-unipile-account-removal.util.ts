import { enqueueJobs } from 'twenty-sdk/logic-function';

import { MESSENGER_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type MessengerRemoveUnipileAccountJobPayload } from 'src/logic-functions/types/messenger-remove-unipile-account-job-payload.type';

export const scheduleMessengerUnipileAccountRemoval = async ({
  unipileAccountId,
  connectedAccountId,
  disconnectedAt,
  attempt = 0,
  delayMs,
}: MessengerRemoveUnipileAccountJobPayload & {
  delayMs?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      MESSENGER_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `messenger-remove-unipile-account-${unipileAccountId}-${attempt}`,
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
