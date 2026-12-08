import { listConnections } from 'twenty-sdk/logic-function';

import { MEET_USER_PROVIDER_NAME } from 'src/constants/meet.constant';

export const hasMeetConnectionForGoogleAccount = async (
  googleUserId: string,
): Promise<boolean> => {
  const connections = await listConnections({
    providerName: MEET_USER_PROVIDER_NAME,
  });

  return connections.some(
    ({ externalAccountId }) => externalAccountId === googleUserId,
  );
};
