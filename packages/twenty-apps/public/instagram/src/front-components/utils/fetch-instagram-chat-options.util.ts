import { RestApiClient } from 'twenty-client-sdk/rest';

import { INSTAGRAM_SETTINGS_ROUTE_PATHS } from 'src/constants/instagram-settings-route-paths.constant';
import { type InstagramChatOptionsPage } from 'src/types/instagram-chat-options-page.type';

export const fetchInstagramChatOptions = ({
  connectedAccountId,
  limit,
}: {
  connectedAccountId: string;
  limit: number;
}): Promise<InstagramChatOptionsPage> =>
  new RestApiClient().post<InstagramChatOptionsPage>(
    `/s${INSTAGRAM_SETTINGS_ROUTE_PATHS.listChats}`,
    { connectedAccountId, limit },
  );
