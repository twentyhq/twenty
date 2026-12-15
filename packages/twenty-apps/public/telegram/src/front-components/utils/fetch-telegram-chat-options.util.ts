import { RestApiClient } from 'twenty-client-sdk/rest';

import { TELEGRAM_SETTINGS_ROUTE_PATHS } from 'src/constants/telegram-settings-route-paths.constant';
import { type TelegramChatOptionsPage } from 'src/types/telegram-chat-options-page.type';

export const fetchTelegramChatOptions = ({
  connectedAccountId,
  limit,
}: {
  connectedAccountId: string;
  limit: number;
}): Promise<TelegramChatOptionsPage> =>
  new RestApiClient().post<TelegramChatOptionsPage>(
    `/s${TELEGRAM_SETTINGS_ROUTE_PATHS.listChats}`,
    { connectedAccountId, limit },
  );
