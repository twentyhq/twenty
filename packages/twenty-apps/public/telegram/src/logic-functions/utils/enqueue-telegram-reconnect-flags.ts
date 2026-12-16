import { isNonEmptyArray } from '@sniptt/guards';
import { enqueueJobs } from 'twenty-sdk/logic-function';

import { TELEGRAM_FLAG_CONNECTIONS_FOR_RECONNECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramReconnectFlagPayload } from 'src/logic-functions/types/telegram-reconnect-flag-payload.type';

export const enqueueTelegramReconnectFlags = async (
  payloads: TelegramReconnectFlagPayload[],
): Promise<void> => {
  if (!isNonEmptyArray(payloads)) {
    return;
  }

  try {
    await enqueueJobs({
      logicFunctionUniversalIdentifier:
        TELEGRAM_FLAG_CONNECTIONS_FOR_RECONNECT_UNIVERSAL_IDENTIFIER,
      jobs: payloads.map((payload) => ({ payload })),
    });
  } catch (error) {
    console.warn('[telegram] could not flag the connection', error);
  }
};
