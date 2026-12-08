import { UnipileMessaging } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import {
  requestUnipile,
  UnipileRequestError,
} from 'src/unipile/utils/request-unipile.util';

export const findUnipileUserChatId = async ({
  accountId,
  userId,
  deadlineAtMs,
}: {
  accountId: string;
  userId: string;
  deadlineAtMs: number;
}): Promise<string | null> => {
  try {
    const { data } = await requestUnipile(
      'get user chat',
      () =>
        new UnipileMessaging().getUserChat({
          ...getUnipileRequestOptions(),
          path: { account_id: accountId, user_id: userId },
        }),
      { deadlineAtMs },
    );

    return data.data[0]?.chat_id ?? null;
  } catch (error) {
    if (error instanceof UnipileRequestError && error.status === 404) {
      return null;
    }

    throw error;
  }
};
