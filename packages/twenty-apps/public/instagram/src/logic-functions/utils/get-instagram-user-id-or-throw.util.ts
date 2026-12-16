import { isString } from '@sniptt/guards';

import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { getInstagramUsername } from 'src/utils/get-instagram-username.util';

export const getInstagramUserIdOrThrow = async ({
  accountId,
  recipient,
  deadlineAtMs,
}: {
  accountId: string;
  recipient: unknown;
  deadlineAtMs: number;
}): Promise<string> => {
  const username = isString(recipient)
    ? getInstagramUsername(recipient)
    : undefined;

  if (username === undefined) {
    throw new Error(
      `${JSON.stringify(recipient)} is not an Instagram username. Use the username, such as @twentycrm, or the profile link.`,
    );
  }

  const user = await getUnipileUser({
    accountId,
    userId: username,
    deadlineAtMs,
  });

  return user.id;
};
