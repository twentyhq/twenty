import { RestApiClient } from 'twenty-client-sdk/rest';

import { GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-connection-status-route-path';
import { type GoogleChatConnectionStatus } from 'src/logic-functions/types/google-chat-connection-status.type';

export const fetchGoogleChatConnectionStatus = () =>
  new RestApiClient().post<GoogleChatConnectionStatus>(
    `/s${GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH}`,
    {},
  );
