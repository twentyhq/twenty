import {
  type AppConnection,
  listMessageChannels,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { getInstagramSettings } from 'src/logic-functions/utils/get-instagram-settings.util';
import { refreshInstagramHistoryImportState } from 'src/logic-functions/utils/refresh-instagram-history-import-state.util';
import { type InstagramConnectionSummary } from 'src/types/instagram-connection-summary.type';
import { type InstagramSettingsView } from 'src/types/instagram-settings-view.type';

const toInstagramConnectionSummary = (
  connection: AppConnection,
): InstagramConnectionSummary => ({
  id: connection.id,
  name: connection.name,
  handle: connection.handle,
  isAuthFailed: isDefined(connection.authFailedAt),
});

export const buildInstagramSettingsView = async ({
  connection,
  connections,
}: {
  connection: AppConnection | undefined;
  connections: AppConnection[];
}): Promise<InstagramSettingsView> => {
  if (!isDefined(connection)) {
    return { isConnected: false };
  }

  const [settings, historyImport, [channel]] = await Promise.all([
    getInstagramSettings(connection.id),
    refreshInstagramHistoryImportState(connection.id),
    listMessageChannels({ connectedAccountId: connection.id }),
  ]);

  return {
    isConnected: true,
    connection: toInstagramConnectionSummary(connection),
    connections: connections.map(toInstagramConnectionSummary),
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
