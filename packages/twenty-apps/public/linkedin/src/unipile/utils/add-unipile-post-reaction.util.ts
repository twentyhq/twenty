import { UnipilePosts } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const addUnipilePostReaction = async ({
  accountId,
  postId,
  reaction,
}: {
  accountId: string;
  postId: string;
  reaction: string;
}): Promise<void> => {
  await requestUnipile(
    'add post reaction',
    () =>
      new UnipilePosts().addPostReaction({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, post_id: postId },
        body: { reaction },
      }),
    { deadlineAtMs: Date.now() },
  );
};
