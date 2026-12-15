import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import {
  kv,
  listMessageChannels,
  type LogicFunctionExecutionContext,
  updateMessageChannel,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_HISTORY_IMPORT_DEBOUNCE_MILLISECONDS } from 'src/constants/telegram-history-import-debounce-milliseconds.constant';
import { TELEGRAM_SETTINGS_ROUTE_PATHS } from 'src/constants/telegram-settings-route-paths.constant';
import { TELEGRAM_UPDATE_SETTINGS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildTelegramSettingsView } from 'src/logic-functions/utils/build-telegram-settings-view.util';
import { findOwnTelegramConnections } from 'src/logic-functions/utils/find-own-telegram-connections.util';
import { getTelegramConnectionKvKey } from 'src/logic-functions/utils/get-telegram-connection-kv-key.util';
import { getTelegramSettings } from 'src/logic-functions/utils/get-telegram-settings.util';
import { hasTelegramImportSettingChanged } from 'src/logic-functions/utils/has-telegram-import-setting-changed.util';
import { parseTelegramSettingsUpdate } from 'src/logic-functions/utils/parse-telegram-settings-update.util';
import { restartTelegramHistoryImport } from 'src/logic-functions/utils/restart-telegram-history-import.util';
import { type TelegramSettingsView } from 'src/types/telegram-settings-view.type';

export const telegramUpdateSettingsHandler = async (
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

  const { visibility, ...settingsUpdate } = parseTelegramSettingsUpdate(
    routePayload.body,
  );
  const previousSettings = await getTelegramSettings(connection.id);
  const settings = { ...previousSettings, ...settingsUpdate };

  await kv.set(
    getTelegramConnectionKvKey({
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
    hasTelegramImportSettingChanged({
      previous: previousSettings,
      next: settings,
    })
  ) {
    await restartTelegramHistoryImport({
      connectedAccountId: connection.id,
      settings,
      delayMs: TELEGRAM_HISTORY_IMPORT_DEBOUNCE_MILLISECONDS,
    });
  }

  return buildTelegramSettingsView({ connection, connections });
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_UPDATE_SETTINGS_UNIVERSAL_IDENTIFIER,
  name: 'telegram-update-settings',
  description:
    'Saves the Telegram sync settings of one of the requesting member connections.',
  timeoutSeconds: 15,
  handler: telegramUpdateSettingsHandler,
  httpRouteTriggerSettings: {
    path: TELEGRAM_SETTINGS_ROUTE_PATHS.update,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
