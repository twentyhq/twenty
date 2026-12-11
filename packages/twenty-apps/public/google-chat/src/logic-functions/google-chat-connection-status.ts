import { defineLogicFunction } from 'twenty-sdk/define';
import { getServerRouteUrl } from 'twenty-sdk/utils';

import {
  GOOGLE_CHAT_CONNECTION_STATUS_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_EVENTS_RESOLVER_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-connection-status-route-path';
import { type GoogleChatConnectionStatus } from 'src/logic-functions/types/google-chat-connection-status.type';
import { getGoogleChatCredentials } from 'src/logic-functions/utils/get-google-chat-credentials';
import { readGoogleChatConnectedDomains } from 'src/logic-functions/utils/read-google-chat-connected-domains';

export const googleChatConnectionStatusHandler =
  async (): Promise<GoogleChatConnectionStatus> => ({
    isConfigured: getGoogleChatCredentials().success,
    endpointUrl: getServerRouteUrl(
      GOOGLE_CHAT_EVENTS_RESOLVER_UNIVERSAL_IDENTIFIER,
    ),
    connectedDomains: await readGoogleChatConnectedDomains(),
  });

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_CONNECTION_STATUS_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-connection-status',
  description:
    'Tells the settings page whether the server credentials are set, which Google Workspace organizations this workspace connected, and the endpoint URL to enter in the Google Chat app configuration.',
  timeoutSeconds: 15,
  httpRouteTriggerSettings: {
    path: GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
  handler: googleChatConnectionStatusHandler,
});
