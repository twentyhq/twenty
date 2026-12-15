import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_SETTINGS_ROUTE_PATHS } from 'src/constants/telegram-settings-route-paths.constant';
import { TELEGRAM_SYNC_HISTORY_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildTelegramSettingsView } from 'src/logic-functions/utils/build-telegram-settings-view.util';
import { findOwnTelegramConnections } from 'src/logic-functions/utils/find-own-telegram-connections.util';
import { getTelegramSettings } from 'src/logic-functions/utils/get-telegram-settings.util';
import { refreshTelegramHistoryImportState } from 'src/logic-functions/utils/refresh-telegram-history-import-state.util';
import { startTelegramHistoryImport } from 'src/logic-functions/utils/start-telegram-history-import.util';
import { type TelegramSettingsView } from 'src/types/telegram-settings-view.type';
import { hasTelegramHistoryToImport } from 'src/utils/has-telegram-history-to-import.util';

export const telegramSyncHistoryHandler = async (
  routePayload: Pick<RoutePayload<Record<string, unknown>>, 'body'>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<TelegramSettingsView> => {
  const { connections, requestedConnection: connection } =
    await findOwnTelegramConnections({
      context,
      requestBody: routePayload.body,
    });

  if (!isDefined(connection)) {
    throw new Error('Connect your Telegram account first.');
  }

  const historyImport = await refreshTelegramHistoryImportState(connection.id);

  if (historyImport?.status !== 'IMPORTING') {
    const settings = await getTelegramSettings(connection.id);

    if (hasTelegramHistoryToImport(settings)) {
      await startTelegramHistoryImport({
        connectedAccountId: connection.id,
        settings,
      });
    }
  }

  return buildTelegramSettingsView({ connection, connections });
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_SYNC_HISTORY_UNIVERSAL_IDENTIFIER,
  name: 'telegram-sync-history',
  description:
    'Retries the Telegram history import of one of the requesting member connections.',
  timeoutSeconds: 15,
  handler: telegramSyncHistoryHandler,
  httpRouteTriggerSettings: {
    path: TELEGRAM_SETTINGS_ROUTE_PATHS.syncHistory,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
