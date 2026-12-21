import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { WHATSAPP_SETTINGS_ROUTE_PATHS } from 'src/constants/whatsapp-settings-route-paths.constant';
import { WHATSAPP_GET_SETTINGS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildWhatsappSettingsView } from 'src/logic-functions/utils/build-whatsapp-settings-view.util';
import { findOwnWhatsappConnections } from 'src/logic-functions/utils/find-own-whatsapp-connections.util';
import { type WhatsappSettingsView } from 'src/types/whatsapp-settings-view.type';

export const whatsappGetSettingsHandler = async (
  routePayload: Pick<RoutePayload<Record<string, unknown>>, 'body'>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<WhatsappSettingsView> => {
  const { connections, requestedConnection } = await findOwnWhatsappConnections(
    {
      context,
      requestBody: routePayload.body,
    },
  );

  // The requested connection may have been removed since the page loaded
  return buildWhatsappSettingsView({
    connection: requestedConnection ?? connections[0],
    connections,
  });
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_GET_SETTINGS_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-get-settings',
  description:
    'Returns the WhatsApp sync settings and history import progress of one of the requesting member connections.',
  timeoutSeconds: 15,
  handler: whatsappGetSettingsHandler,
  httpRouteTriggerSettings: {
    path: WHATSAPP_SETTINGS_ROUTE_PATHS.get,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
