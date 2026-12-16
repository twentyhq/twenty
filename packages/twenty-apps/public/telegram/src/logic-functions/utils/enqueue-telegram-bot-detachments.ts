import { isNonEmptyArray } from '@sniptt/guards';
import { enqueueJobs } from 'twenty-sdk/logic-function';

import { TELEGRAM_DETACH_BOT_FROM_CONNECTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramBotDetachmentPayload } from 'src/logic-functions/types/telegram-bot-detachment-payload.type';

export const enqueueTelegramBotDetachments = async (
  payloads: TelegramBotDetachmentPayload[],
): Promise<void> => {
  if (!isNonEmptyArray(payloads)) {
    return;
  }

  try {
    await enqueueJobs({
      logicFunctionUniversalIdentifier:
        TELEGRAM_DETACH_BOT_FROM_CONNECTIONS_UNIVERSAL_IDENTIFIER,
      jobs: payloads.map((payload) => ({ payload })),
    });
  } catch (error) {
    console.warn('[telegram] could not flag the connection', error);
  }
};
