import { isNonEmptyString } from '@sniptt/guards';
import { enqueueJobs } from 'twenty-sdk/logic-function';

import { WHATSAPP_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type WhatsappRemoveUnipileAccountJobPayload } from 'src/logic-functions/types/whatsapp-remove-unipile-account-job-payload.type';

export const scheduleWhatsappUnipileAccountRemoval = async ({
  unipileAccountId,
  connectedAccountId,
  disconnectedAt,
  attempt = 0,
  delayMs,
}: WhatsappRemoveUnipileAccountJobPayload & {
  delayMs?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      WHATSAPP_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        // Finished jobs keep their id for a while, so each disconnect gets its own
        jobId: [
          'whatsapp-remove-unipile-account',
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
