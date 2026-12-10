import { UnipileUsers } from '@unipile/sdk';
import { isDefined } from 'twenty-sdk/utils';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

const UNIPILE_FOLLOWING_PAGE_SIZE = 100;

const UNIPILE_FOLLOWING_MAX_PAGES = 10;

export type UnipileUserFollowState = 'followed' | 'notFollowed' | 'unknown';

export const getUnipileUserFollowState = async ({
  accountId,
  userId,
  deadlineAtMs,
}: {
  accountId: string;
  userId: string;
  deadlineAtMs?: number;
}): Promise<UnipileUserFollowState> => {
  let cursor: string | undefined;

  for (let page = 0; page < UNIPILE_FOLLOWING_MAX_PAGES; page++) {
    const { data } = await requestUnipile(
      'list following',
      () =>
        new UnipileUsers().listUserFollowing({
          ...getUnipileRequestOptions(),
          path: { account_id: accountId, user_id: 'me' },
          query: { cursor, limit: UNIPILE_FOLLOWING_PAGE_SIZE },
        }),
      { deadlineAtMs },
    );

    if (data.data.some(({ id }) => id === userId)) {
      return 'followed';
    }

    cursor = data.next_cursor;

    if (!isDefined(cursor)) {
      return 'notFollowed';
    }
  }

  return 'unknown';
};
