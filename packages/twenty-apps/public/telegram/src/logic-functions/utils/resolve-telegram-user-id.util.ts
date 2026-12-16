import { isTelegramUserIdHandle } from 'src/logic-functions/utils/get-telegram-handle.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

export const resolveTelegramUserId = async ({
  unipileAccountId,
  handle,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  handle: string;
  deadlineAtMs: number;
}): Promise<string> => {
  if (isTelegramUserIdHandle(handle)) {
    return handle;
  }

  const user = await getUnipileUser({
    accountId: unipileAccountId,
    userId: handle,
    deadlineAtMs,
  });

  return user.id;
};
