import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { getTelegramConnectionKvKey } from 'src/logic-functions/utils/get-telegram-connection-kv-key.util';
import { isLegacyTelegramLoginConnection } from 'src/logic-functions/utils/is-legacy-telegram-login-connection.util';

export const getConnectionTelegramUserId = async ({
  connectedAccountId,
  externalAccountId,
}: {
  connectedAccountId: string;
  externalAccountId: string | null | undefined;
}): Promise<string | undefined> => {
  if (isLegacyTelegramLoginConnection(externalAccountId)) {
    return externalAccountId ?? undefined;
  }

  const telegramUserId = await kv.get<string>(
    getTelegramConnectionKvKey({ kind: 'bot-user', connectedAccountId }),
  );

  return isNonEmptyString(telegramUserId) ? telegramUserId : undefined;
};
