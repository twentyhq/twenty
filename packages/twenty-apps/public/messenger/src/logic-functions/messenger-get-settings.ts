import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { MESSENGER_SETTINGS_ROUTE_PATHS } from 'src/constants/messenger-settings.constant';
import { MESSENGER_GET_SETTINGS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildMessengerSettingsView } from 'src/logic-functions/utils/build-messenger-settings-view.util';
import { findOwnMessengerConnections } from 'src/logic-functions/utils/find-own-messenger-connections.util';
import { type MessengerSettingsView } from 'src/types/messenger-settings-view.type';

export const messengerGetSettingsHandler = async (
  routePayload: Pick<RoutePayload<Record<string, unknown>>, 'body'>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<MessengerSettingsView> => {
  const { connections, requestedConnection } =
    await findOwnMessengerConnections({
      context,
      requestBody: routePayload.body,
    });

  // The requested connection may have been removed since the page loaded
  return buildMessengerSettingsView({
    connection: requestedConnection ?? connections[0],
    connections,
  });
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_GET_SETTINGS_UNIVERSAL_IDENTIFIER,
  name: 'messenger-get-settings',
  description:
    'Returns the Messenger sync settings and history import progress of one of the requesting member connections.',
  timeoutSeconds: 15,
  handler: messengerGetSettingsHandler,
  httpRouteTriggerSettings: {
    path: MESSENGER_SETTINGS_ROUTE_PATHS.get,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
