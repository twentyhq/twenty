import { type AppConnection, listConnections } from 'twenty-sdk/logic-function';

import { MESSENGER_PROVIDER_NAME } from 'src/constants/messenger-unipile.constant';

export const findMessengerConnectionByUnipileAccountId = async (
  unipileAccountId: string,
): Promise<AppConnection | undefined> => {
  const connections = await listConnections({
    providerName: MESSENGER_PROVIDER_NAME,
  });

  return connections.find(
    (connection) => connection.externalAccountId === unipileAccountId,
  );
};
