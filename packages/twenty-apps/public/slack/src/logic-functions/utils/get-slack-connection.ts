import { listConnections } from 'twenty-sdk/logic-function';

import { findPreferredSlackConnection } from 'src/logic-functions/utils/find-preferred-slack-connection';
import { getConnectionAccessTokenOrThrow } from 'src/logic-functions/utils/get-connection-access-token-or-throw';

export const getSlackConnection = async (): Promise<
  | { success: true; accessToken: string; connectionId: string }
  | { success: false; error: string; isConnectionMissing?: boolean }
> => {
  try {
    const connections = await listConnections({ providerName: 'slack' });
    const connection = findPreferredSlackConnection(connections);

    if (!connection) {
      return {
        success: false,
        error:
          'Slack is not connected. Open the Slack app settings and click "Add connection" first.',
        isConnectionMissing: true,
      };
    }

    return {
      success: true,
      accessToken: getConnectionAccessTokenOrThrow(connection),
      connectionId: connection.id,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to load Slack connection.';

    return { success: false, error: message };
  }
};
