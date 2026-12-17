import {
  type AppConnection,
  listMessageChannels,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { getMessengerSettings } from 'src/logic-functions/utils/get-messenger-settings.util';
import { refreshMessengerHistoryImportState } from 'src/logic-functions/utils/refresh-messenger-history-import-state.util';
import { type MessengerConnectionSummary } from 'src/types/messenger-connection-summary.type';
import { type MessengerSettingsView } from 'src/types/messenger-settings-view.type';

const toMessengerConnectionSummary = (
  connection: AppConnection,
): MessengerConnectionSummary => ({
  id: connection.id,
  name: connection.name,
  handle: connection.handle,
  isAuthFailed: isDefined(connection.authFailedAt),
});

export const buildMessengerSettingsView = async ({
  connection,
  connections,
}: {
  connection: AppConnection | undefined;
  connections: AppConnection[];
}): Promise<MessengerSettingsView> => {
  if (!isDefined(connection)) {
    return { isConnected: false };
  }

  const [settings, historyImport, [channel]] = await Promise.all([
    getMessengerSettings(connection.id),
    refreshMessengerHistoryImportState(connection.id),
    listMessageChannels({ connectedAccountId: connection.id }),
  ]);

  return {
    isConnected: true,
    connection: toMessengerConnectionSummary(connection),
    connections: connections.map(toMessengerConnectionSummary),
    settings: {
      ...settings,
      visibility:
        channel?.visibility === 'SHARE_EVERYTHING'
          ? 'SHARE_EVERYTHING'
          : 'METADATA',
    },
    historyImport,
  };
};
