import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import {
  kv,
  listMessageChannels,
  type LogicFunctionExecutionContext,
  updateMessageChannel,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_HISTORY_IMPORT_DEBOUNCE_MILLISECONDS } from 'src/constants/instagram-history-import-debounce-milliseconds.constant';
import { INSTAGRAM_SETTINGS_ROUTE_PATHS } from 'src/constants/instagram-settings-route-paths.constant';
import { INSTAGRAM_UPDATE_SETTINGS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildInstagramSettingsView } from 'src/logic-functions/utils/build-instagram-settings-view.util';
import { findOwnInstagramConnections } from 'src/logic-functions/utils/find-own-instagram-connections.util';
import { getInstagramConnectionKvKey } from 'src/logic-functions/utils/get-instagram-connection-kv-key.util';
import { getInstagramSettings } from 'src/logic-functions/utils/get-instagram-settings.util';
import { hasInstagramImportSettingChanged } from 'src/logic-functions/utils/has-instagram-import-setting-changed.util';
import { parseInstagramSettingsUpdate } from 'src/logic-functions/utils/parse-instagram-settings-update.util';
import { restartInstagramHistoryImport } from 'src/logic-functions/utils/restart-instagram-history-import.util';
import { type InstagramSettingsView } from 'src/types/instagram-settings-view.type';

export const instagramUpdateSettingsHandler = async (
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

  const { visibility, ...settingsUpdate } = parseInstagramSettingsUpdate(
    routePayload.body,
  );
  const previousSettings = await getInstagramSettings(connection.id);
  const settings = { ...previousSettings, ...settingsUpdate };

  await kv.set(
    getInstagramConnectionKvKey({
      kind: 'settings',
      connectedAccountId: connection.id,
    }),
    settings,
  );

  if (isDefined(visibility)) {
    const [channel] = await listMessageChannels({
      connectedAccountId: connection.id,
    });

    if (isDefined(channel)) {
      await updateMessageChannel({ id: channel.id, visibility });
    }
  }

  if (
    hasInstagramImportSettingChanged({
      previous: previousSettings,
      next: settings,
    })
  ) {
    await restartInstagramHistoryImport({
      connectedAccountId: connection.id,
      settings,
      delayMs: INSTAGRAM_HISTORY_IMPORT_DEBOUNCE_MILLISECONDS,
    });
  }

  return buildInstagramSettingsView({ connection, connections });
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_UPDATE_SETTINGS_UNIVERSAL_IDENTIFIER,
  name: 'instagram-update-settings',
  description:
    'Saves the Instagram sync settings of one of the requesting member connections.',
  timeoutSeconds: 15,
  handler: instagramUpdateSettingsHandler,
  httpRouteTriggerSettings: {
    path: INSTAGRAM_SETTINGS_ROUTE_PATHS.update,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
