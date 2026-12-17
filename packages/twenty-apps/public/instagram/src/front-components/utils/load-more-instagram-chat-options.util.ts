import { enqueueSnackbar, t } from 'twenty-sdk/front-component';

import { fetchInstagramChatOptions } from 'src/front-components/utils/fetch-instagram-chat-options.util';
import { type InstagramChatOptionsPage } from 'src/types/instagram-chat-options-page.type';

export const loadMoreInstagramChatOptions = async ({
  connectedAccountId,
  limit,
}: {
  connectedAccountId: string;
  limit: number;
}): Promise<InstagramChatOptionsPage | undefined> => {
  try {
    return await fetchInstagramChatOptions({ connectedAccountId, limit });
  } catch {
    enqueueSnackbar({
      message: t('Could not load more Instagram conversations.'),
      variant: 'error',
    });

    return undefined;
  }
};
