import { kv } from 'twenty-sdk/logic-function';

const getTelegramUnipileAccountLinkedAtKey = (unipileAccountId: string) =>
  `telegram-unipile-account-linked-at:${unipileAccountId}`;

export const recordTelegramUnipileAccountLinkedAt = (
  unipileAccountId: string,
): Promise<void> =>
  kv.set(
    getTelegramUnipileAccountLinkedAtKey(unipileAccountId),
    new Date().toISOString(),
  );

export const getTelegramUnipileAccountLinkedAt = (
  unipileAccountId: string,
): Promise<string | null> =>
  kv.get<string>(getTelegramUnipileAccountLinkedAtKey(unipileAccountId));

export const deleteTelegramUnipileAccountLinkedAt = async (
  unipileAccountId: string,
): Promise<void> => {
  await kv.delete(getTelegramUnipileAccountLinkedAtKey(unipileAccountId));
};
