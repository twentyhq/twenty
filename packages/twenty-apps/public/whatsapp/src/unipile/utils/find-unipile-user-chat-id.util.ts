import { UnipileMessaging } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import {
  requestUnipile,
  UnipileRequestError,
} from 'src/unipile/utils/request-unipile.util';

const UNIPILE_NOT_FOUND_STATUS = 404;

export const findUnipileUserChatId = async ({
  accountId,
  userId,
}: {
  accountId: string;
  userId: string;
}): Promise<string | null> => {
  try {
    const { data } = await requestUnipile('get user chat', () =>
      new UnipileMessaging().getUserChat({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, user_id: userId },
      }),
    );

    return data.data[0]?.chat_id ?? null;
  } catch (error) {
    // Unipile answers 404 when the account has never chatted with this user
    if (
      error instanceof UnipileRequestError &&
      error.status === UNIPILE_NOT_FOUND_STATUS
    ) {
      return null;
    }

    throw error;
  }
};
