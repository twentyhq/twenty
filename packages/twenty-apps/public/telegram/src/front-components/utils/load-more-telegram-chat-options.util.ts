import { enqueueSnackbar, t } from 'twenty-sdk/front-component';

import { fetchTelegramChatOptions } from 'src/front-components/utils/fetch-telegram-chat-options.util';
import { type TelegramChatOptionsPage } from 'src/types/telegram-chat-options-page.type';

export const loadMoreTelegramChatOptions = async ({
  connectedAccountId,
  limit,
}: {
  connectedAccountId: string;
  limit: number;
}): Promise<TelegramChatOptionsPage | undefined> => {
  try {
    return await fetchTelegramChatOptions({ connectedAccountId, limit });
  } catch {
    enqueueSnackbar({
      message: t('Could not load more Telegram conversations.'),
      variant: 'error',
    });

    return undefined;
  }
};
