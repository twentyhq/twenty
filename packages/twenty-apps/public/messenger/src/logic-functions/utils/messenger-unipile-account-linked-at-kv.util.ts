import { kv } from 'twenty-sdk/logic-function';

const getMessengerUnipileAccountLinkedAtKey = (unipileAccountId: string) =>
  `messenger-unipile-account-linked-at:${unipileAccountId}`;

export const recordMessengerUnipileAccountLinkedAt = (
  unipileAccountId: string,
): Promise<void> =>
  kv.set(
    getMessengerUnipileAccountLinkedAtKey(unipileAccountId),
    new Date().toISOString(),
  );

export const getMessengerUnipileAccountLinkedAt = (
  unipileAccountId: string,
): Promise<string | null> =>
  kv.get<string>(getMessengerUnipileAccountLinkedAtKey(unipileAccountId));

export const deleteMessengerUnipileAccountLinkedAt = async (
  unipileAccountId: string,
): Promise<void> => {
  await kv.delete(getMessengerUnipileAccountLinkedAtKey(unipileAccountId));
};
