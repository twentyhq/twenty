import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { TELEGRAM_SETTINGS_ROUTE_PATHS } from 'src/constants/telegram-settings-route-paths.constant';
import { TELEGRAM_GET_SETTINGS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildTelegramSettingsView } from 'src/logic-functions/utils/build-telegram-settings-view.util';
import { findOwnTelegramConnections } from 'src/logic-functions/utils/find-own-telegram-connections.util';
import { type TelegramSettingsView } from 'src/types/telegram-settings-view.type';

export const telegramGetSettingsHandler = async (
  routePayload: Pick<RoutePayload<Record<string, unknown>>, 'body'>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<TelegramSettingsView> => {
  const { connections, requestedConnection } = await findOwnTelegramConnections(
    {
      context,
      requestBody: routePayload.body,
    },
  );

  // The requested connection may have been removed since the page loaded
  return buildTelegramSettingsView({
    connection: requestedConnection ?? connections[0],
    connections,
  });
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_GET_SETTINGS_UNIVERSAL_IDENTIFIER,
  name: 'telegram-get-settings',
  description:
    'Returns the Telegram sync settings and history import progress of one of the requesting member connections.',
  timeoutSeconds: 15,
  handler: telegramGetSettingsHandler,
  httpRouteTriggerSettings: {
    path: TELEGRAM_SETTINGS_ROUTE_PATHS.get,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
