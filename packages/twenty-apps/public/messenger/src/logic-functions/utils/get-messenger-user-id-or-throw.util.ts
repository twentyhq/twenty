import { isString } from '@sniptt/guards';

import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { getMessengerUsername } from 'src/utils/get-messenger-username.util';

export const getMessengerUserIdOrThrow = async ({
  accountId,
  recipient,
  deadlineAtMs,
}: {
  accountId: string;
  recipient: unknown;
  deadlineAtMs: number;
}): Promise<string> => {
  const username = isString(recipient)
    ? getMessengerUsername(recipient)
    : undefined;

  if (username === undefined) {
    throw new Error(
      `${JSON.stringify(recipient)} is not a Messenger username. Use the username, such as @twentycrm, or the profile link.`,
    );
  }

  const user = await getUnipileUser({
    accountId,
    userId: username,
    deadlineAtMs,
  });

  return user.id;
};
