import { kv } from 'twenty-sdk/logic-function';

const getInstagramUnipileAccountLinkedAtKey = (unipileAccountId: string) =>
  `instagram-unipile-account-linked-at:${unipileAccountId}`;

export const recordInstagramUnipileAccountLinkedAt = (
  unipileAccountId: string,
): Promise<void> =>
  kv.set(
    getInstagramUnipileAccountLinkedAtKey(unipileAccountId),
    new Date().toISOString(),
  );

export const getInstagramUnipileAccountLinkedAt = (
  unipileAccountId: string,
): Promise<string | null> =>
  kv.get<string>(getInstagramUnipileAccountLinkedAtKey(unipileAccountId));

export const deleteInstagramUnipileAccountLinkedAt = async (
  unipileAccountId: string,
): Promise<void> => {
  await kv.delete(getInstagramUnipileAccountLinkedAtKey(unipileAccountId));
};
