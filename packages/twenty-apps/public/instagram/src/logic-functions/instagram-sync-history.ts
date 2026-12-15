import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_SETTINGS_ROUTE_PATHS } from 'src/constants/instagram-settings-route-paths.constant';
import { INSTAGRAM_SYNC_HISTORY_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildInstagramSettingsView } from 'src/logic-functions/utils/build-instagram-settings-view.util';
import { findOwnInstagramConnections } from 'src/logic-functions/utils/find-own-instagram-connections.util';
import { getInstagramSettings } from 'src/logic-functions/utils/get-instagram-settings.util';
import { refreshInstagramHistoryImportState } from 'src/logic-functions/utils/refresh-instagram-history-import-state.util';
import { startInstagramHistoryImport } from 'src/logic-functions/utils/start-instagram-history-import.util';
import { type InstagramSettingsView } from 'src/types/instagram-settings-view.type';
import { hasInstagramHistoryToImport } from 'src/utils/has-instagram-history-to-import.util';

export const instagramSyncHistoryHandler = async (
  routePayload: Pick<RoutePayload<Record<string, unknown>>, 'body'>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<InstagramSettingsView> => {
  const { connections, requestedConnection: connection } =
    await findOwnInstagramConnections({
      context,
      requestBody: routePayload.body,
    });

  if (!isDefined(connection)) {
    throw new Error('Connect your Instagram account first.');
  }

  const historyImport = await refreshInstagramHistoryImportState(connection.id);

  if (historyImport?.status !== 'IMPORTING') {
    const settings = await getInstagramSettings(connection.id);

    if (hasInstagramHistoryToImport(settings)) {
      await startInstagramHistoryImport({
        connectedAccountId: connection.id,
        settings,
      });
    }
  }

  return buildInstagramSettingsView({ connection, connections });
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_SYNC_HISTORY_UNIVERSAL_IDENTIFIER,
  name: 'instagram-sync-history',
  description:
    'Retries the Instagram history import of one of the requesting member connections.',
  timeoutSeconds: 15,
  handler: instagramSyncHistoryHandler,
  httpRouteTriggerSettings: {
    path: INSTAGRAM_SETTINGS_ROUTE_PATHS.syncHistory,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
