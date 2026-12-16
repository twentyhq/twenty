import { type AppConnection, listConnections } from 'twenty-sdk/logic-function';

import { TELEGRAM_PROVIDER_NAME } from 'src/constants/telegram-sync';
import { getConnectionTelegramUserId } from 'src/logic-functions/utils/get-connection-telegram-user-id.util';

export const findTelegramBotUserConnection = async (
  telegramUserId: string,
): Promise<AppConnection | undefined> => {
  const connections = await listConnections({
    providerName: TELEGRAM_PROVIDER_NAME,
  });

  for (const connection of connections) {
    if (
      (await getConnectionTelegramUserId({
        connectedAccountId: connection.id,
        externalAccountId: connection.externalAccountId,
      })) === telegramUserId
    ) {
      return connection;
    }
  }

  return undefined;
};
