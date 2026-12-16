import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_SETTINGS_ROUTE_PATHS } from 'src/constants/messenger-settings.constant';
import { MESSENGER_SYNC_HISTORY_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildMessengerSettingsView } from 'src/logic-functions/utils/build-messenger-settings-view.util';
import { findOwnMessengerConnections } from 'src/logic-functions/utils/find-own-messenger-connections.util';
import { getMessengerSettings } from 'src/logic-functions/utils/get-messenger-settings.util';
import { refreshMessengerHistoryImportState } from 'src/logic-functions/utils/refresh-messenger-history-import-state.util';
import { startMessengerHistoryImport } from 'src/logic-functions/utils/start-messenger-history-import.util';
import { type MessengerSettingsView } from 'src/types/messenger-settings-view.type';
import { hasMessengerHistoryToImport } from 'src/utils/has-messenger-history-to-import.util';

export const messengerSyncHistoryHandler = async (
  routePayload: Pick<RoutePayload<Record<string, unknown>>, 'body'>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<MessengerSettingsView> => {
  const { connections, requestedConnection: connection } =
    await findOwnMessengerConnections({
      context,
      requestBody: routePayload.body,
    });

  if (!isDefined(connection)) {
    throw new Error('Connect your Messenger account first.');
  }

  const historyImport = await refreshMessengerHistoryImportState(connection.id);

  if (historyImport?.status !== 'IMPORTING') {
    const settings = await getMessengerSettings(connection.id);

    if (hasMessengerHistoryToImport(settings)) {
      await startMessengerHistoryImport({
        connectedAccountId: connection.id,
        settings,
      });
    }
  }

  return buildMessengerSettingsView({ connection, connections });
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_SYNC_HISTORY_UNIVERSAL_IDENTIFIER,
  name: 'messenger-sync-history',
  description:
    'Retries the Messenger history import of one of the requesting member connections.',
  timeoutSeconds: 15,
  handler: messengerSyncHistoryHandler,
  httpRouteTriggerSettings: {
    path: MESSENGER_SETTINGS_ROUTE_PATHS.syncHistory,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
