import { type AppConnection, listConnections } from 'twenty-sdk/logic-function';

import { INSTAGRAM_PROVIDER_NAME } from 'src/constants/instagram-provider-name.constant';

export const findInstagramConnectionByUnipileAccountId = async (
  unipileAccountId: string,
): Promise<AppConnection | undefined> => {
  const connections = await listConnections({
    providerName: INSTAGRAM_PROVIDER_NAME,
  });

  return connections.find(
    (connection) => connection.externalAccountId === unipileAccountId,
  );
};
