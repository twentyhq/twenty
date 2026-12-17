import { isNonEmptyString } from '@sniptt/guards';
import { enqueueJobs } from 'twenty-sdk/logic-function';

import { TELEGRAM_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramRemoveUnipileAccountJobPayload } from 'src/logic-functions/types/telegram-remove-unipile-account-job-payload.type';

export const scheduleTelegramUnipileAccountRemoval = async ({
  unipileAccountId,
  connectedAccountId,
  disconnectedAt,
  attempt = 0,
  delayMs,
}: TelegramRemoveUnipileAccountJobPayload & {
  delayMs?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      TELEGRAM_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        // Finished jobs keep their id for a while, so each disconnect gets its own
        jobId: [
          'telegram-remove-unipile-account',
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
