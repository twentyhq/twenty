import { UnipileMessaging } from '@unipile/sdk';

import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import {
  requestUnipile,
  UnipileRequestError,
} from 'src/unipile/utils/request-unipile.util';

const UNIPILE_NOT_FOUND_STATUS = 404;

export const getUnipileMessageIfExists = async ({
  accountId,
  chatId,
  messageId,
  deadlineAtMs,
}: {
  accountId: string;
  chatId: string;
  messageId: string;
  deadlineAtMs?: number;
}): Promise<
  Pick<UnipileMessage, 'text' | 'is_deleted' | 'is_edited'> | undefined
> => {
  try {
    const { data } = await requestUnipile(
      'get message',
      () =>
        new UnipileMessaging().getMessage({
          ...getUnipileRequestOptions(),
          path: {
            account_id: accountId,
            chat_id: chatId,
            message_id: messageId,
          },
        }),
      { deadlineAtMs },
    );

    return data;
  } catch (error) {
    if (
      error instanceof UnipileRequestError &&
      error.status === UNIPILE_NOT_FOUND_STATUS
    ) {
      return undefined;
    }

    throw error;
  }
};
