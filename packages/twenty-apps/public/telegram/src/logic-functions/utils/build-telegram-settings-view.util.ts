import {
  type AppConnection,
  listMessageChannels,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { getTelegramSettings } from 'src/logic-functions/utils/get-telegram-settings.util';
import { refreshTelegramHistoryImportState } from 'src/logic-functions/utils/refresh-telegram-history-import-state.util';
import { type TelegramConnectionSummary } from 'src/types/telegram-connection-summary.type';
import { type TelegramSettingsView } from 'src/types/telegram-settings-view.type';

const toTelegramConnectionSummary = (
  connection: AppConnection,
): TelegramConnectionSummary => ({
  id: connection.id,
  name: connection.name,
  handle: connection.handle,
  isAuthFailed: isDefined(connection.authFailedAt),
});

export const buildTelegramSettingsView = async ({
  connection,
  connections,
}: {
  connection: AppConnection | undefined;
  connections: AppConnection[];
}): Promise<TelegramSettingsView> => {
  if (!isDefined(connection)) {
    return { isConnected: false };
  }

  const [settings, historyImport, [channel]] = await Promise.all([
    getTelegramSettings(connection.id),
    refreshTelegramHistoryImportState(connection.id),
    listMessageChannels({ connectedAccountId: connection.id }),
  ]);

  return {
    isConnected: true,
    connection: toTelegramConnectionSummary(connection),
    connections: connections.map(toTelegramConnectionSummary),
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
