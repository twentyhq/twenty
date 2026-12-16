import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import {
  kv,
  listMessageChannels,
  type LogicFunctionExecutionContext,
  updateMessageChannel,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_HISTORY_IMPORT_DEBOUNCE_MILLISECONDS } from 'src/constants/messenger-history-import.constant';
import { MESSENGER_SETTINGS_ROUTE_PATHS } from 'src/constants/messenger-settings.constant';
import { MESSENGER_UPDATE_SETTINGS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildMessengerSettingsView } from 'src/logic-functions/utils/build-messenger-settings-view.util';
import { findOwnMessengerConnections } from 'src/logic-functions/utils/find-own-messenger-connections.util';
import { getMessengerConnectionKvKey } from 'src/logic-functions/utils/get-messenger-connection-kv-key.util';
import { getMessengerSettings } from 'src/logic-functions/utils/get-messenger-settings.util';
import { hasMessengerImportSettingChanged } from 'src/logic-functions/utils/has-messenger-import-setting-changed.util';
import { parseMessengerSettingsUpdate } from 'src/logic-functions/utils/parse-messenger-settings-update.util';
import { restartMessengerHistoryImport } from 'src/logic-functions/utils/restart-messenger-history-import.util';
import { type MessengerSettingsView } from 'src/types/messenger-settings-view.type';

export const messengerUpdateSettingsHandler = async (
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

  const { visibility, ...settingsUpdate } = parseMessengerSettingsUpdate(
    routePayload.body,
  );
  const previousSettings = await getMessengerSettings(connection.id);
  const settings = { ...previousSettings, ...settingsUpdate };

  await kv.set(
    getMessengerConnectionKvKey({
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
    hasMessengerImportSettingChanged({
      previous: previousSettings,
      next: settings,
    })
  ) {
    await restartMessengerHistoryImport({
      connectedAccountId: connection.id,
      settings,
      delayMs: MESSENGER_HISTORY_IMPORT_DEBOUNCE_MILLISECONDS,
    });
  }

  return buildMessengerSettingsView({ connection, connections });
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_UPDATE_SETTINGS_UNIVERSAL_IDENTIFIER,
  name: 'messenger-update-settings',
  description:
    'Saves the Messenger sync settings of one of the requesting member connections.',
  timeoutSeconds: 15,
  handler: messengerUpdateSettingsHandler,
  httpRouteTriggerSettings: {
    path: MESSENGER_SETTINGS_ROUTE_PATHS.update,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
