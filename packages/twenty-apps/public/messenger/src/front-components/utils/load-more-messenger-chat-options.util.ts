import { enqueueSnackbar, t } from 'twenty-sdk/front-component';

import { fetchMessengerChatOptions } from 'src/front-components/utils/fetch-messenger-chat-options.util';
import { type MessengerChatOptionsPage } from 'src/types/messenger-chat-options-page.type';

export const loadMoreMessengerChatOptions = async ({
  connectedAccountId,
  limit,
}: {
  connectedAccountId: string;
  limit: number;
}): Promise<MessengerChatOptionsPage | undefined> => {
  try {
    return await fetchMessengerChatOptions({ connectedAccountId, limit });
  } catch {
    enqueueSnackbar({
      message: t('Could not load more Messenger conversations.'),
      variant: 'error',
    });

    return undefined;
  }
};
