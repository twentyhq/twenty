import { UnipileUsers } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const getLatestUnipileUserPost = async ({
  accountId,
  userId,
  deadlineAtMs,
}: {
  accountId: string;
  userId: string;
  deadlineAtMs?: number;
}) => {
  const { data } = await requestUnipile(
    'list user posts',
    () =>
      new UnipileUsers().getPostsList({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, user_id: userId },
        query: { limit: 1 },
      }),
    { deadlineAtMs },
  );

  const [latestPost] = data.data;

  return latestPost;
};
