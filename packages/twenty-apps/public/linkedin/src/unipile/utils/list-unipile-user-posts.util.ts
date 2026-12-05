import { UnipileUsers } from '@unipile/sdk';

import { type UnipilePost } from 'src/unipile/types/unipile-post.type';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const listUnipileUserPosts = async ({
  accountId,
  userId,
  limit,
}: {
  accountId: string;
  userId: string;
  limit: number;
}): Promise<UnipilePost[]> => {
  const { data } = await requestUnipile(
    'list user posts',
    () =>
      new UnipileUsers().getPostsList({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, user_id: userId },
        query: { limit },
      }),
    { deadlineAtMs: Date.now() },
  );

  return data.data;
};
