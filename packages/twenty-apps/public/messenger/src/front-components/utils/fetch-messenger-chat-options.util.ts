import { RestApiClient } from 'twenty-client-sdk/rest';

import { MESSENGER_SETTINGS_ROUTE_PATHS } from 'src/constants/messenger-settings.constant';
import { type MessengerChatOptionsPage } from 'src/types/messenger-chat-options-page.type';

export const fetchMessengerChatOptions = ({
  connectedAccountId,
  limit,
}: {
  connectedAccountId: string;
  limit: number;
}): Promise<MessengerChatOptionsPage> =>
  new RestApiClient().post<MessengerChatOptionsPage>(
    `/s${MESSENGER_SETTINGS_ROUTE_PATHS.listChats}`,
    { connectedAccountId, limit },
  );
