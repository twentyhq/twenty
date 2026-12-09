import { UnipilePosts } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const addUnipilePostComment = async ({
  accountId,
  postId,
  text,
}: {
  accountId: string;
  postId: string;
  text: string;
}): Promise<string> => {
  const { data } = await requestUnipile(
    'add post comment',
    () =>
      new UnipilePosts().addPostComment({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, post_id: postId },
        body: { text },
      }),
    { deadlineAtMs: Date.now() },
  );

  return data.id;
};
