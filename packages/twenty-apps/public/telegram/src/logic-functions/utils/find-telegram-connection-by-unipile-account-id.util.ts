import { type AppConnection, listConnections } from 'twenty-sdk/logic-function';

import { TELEGRAM_PROVIDER_NAME } from 'src/constants/telegram-provider-name.constant';

export const findTelegramConnectionByUnipileAccountId = async (
  unipileAccountId: string,
): Promise<AppConnection | undefined> => {
  const connections = await listConnections({
    providerName: TELEGRAM_PROVIDER_NAME,
  });

  return connections.find(
    (connection) => connection.externalAccountId === unipileAccountId,
  );
};
