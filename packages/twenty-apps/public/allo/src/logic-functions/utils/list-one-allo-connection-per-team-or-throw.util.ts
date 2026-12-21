import {
  type AppConnection,
  listConnections,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CONNECTION_PROVIDER_NAME } from 'src/constants/allo-connection-provider-name.constant';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

// Keys of one Allo team share its contacts, so pushing through each of them would send every record twice
export const listOneAlloConnectionPerTeamOrThrow = async (): Promise<
  AppConnection[]
> => {
  const connections = await listConnections({
    providerName: ALLO_CONNECTION_PROVIDER_NAME,
  }).catch((error: unknown) => {
    throw new RetryableLogicFunctionError(
      `[allo] Could not list the Allo connections: ${toErrorMessage(error)}`,
    );
  });
  const workingConnectionsFirst = [...connections].sort(
    (left, right) =>
      Number(isDefined(left.authFailedAt)) -
      Number(isDefined(right.authFailedAt)),
  );
  const connectionByTeam = new Map<string, AppConnection>();

  for (const connection of workingConnectionsFirst) {
    const teamKey = connection.externalAccountId ?? connection.id;

    if (!connectionByTeam.has(teamKey)) {
      connectionByTeam.set(teamKey, connection);
    }
  }

  return [...connectionByTeam.values()];
};
