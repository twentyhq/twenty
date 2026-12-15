import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { INSTAGRAM_SETTINGS_ROUTE_PATHS } from 'src/constants/instagram-settings-route-paths.constant';
import { INSTAGRAM_GET_SETTINGS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildInstagramSettingsView } from 'src/logic-functions/utils/build-instagram-settings-view.util';
import { findOwnInstagramConnections } from 'src/logic-functions/utils/find-own-instagram-connections.util';
import { type InstagramSettingsView } from 'src/types/instagram-settings-view.type';

export const instagramGetSettingsHandler = async (
  routePayload: Pick<RoutePayload<Record<string, unknown>>, 'body'>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<InstagramSettingsView> => {
  const { connections, requestedConnection } = await findOwnInstagramConnections(
    {
      context,
      requestBody: routePayload.body,
    },
  );

  // The requested connection may have been removed since the page loaded
  return buildInstagramSettingsView({
    connection: requestedConnection ?? connections[0],
    connections,
  });
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_GET_SETTINGS_UNIVERSAL_IDENTIFIER,
  name: 'instagram-get-settings',
  description:
    'Returns the Instagram sync settings and history import progress of one of the requesting member connections.',
  timeoutSeconds: 15,
  handler: instagramGetSettingsHandler,
  httpRouteTriggerSettings: {
    path: INSTAGRAM_SETTINGS_ROUTE_PATHS.get,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
