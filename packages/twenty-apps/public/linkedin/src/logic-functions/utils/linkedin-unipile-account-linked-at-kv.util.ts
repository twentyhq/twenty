import { kv } from 'twenty-sdk/logic-function';

const getLinkedinUnipileAccountLinkedAtKey = (unipileAccountId: string) =>
  `linkedin-unipile-account-linked-at:${unipileAccountId}`;

export const recordLinkedinUnipileAccountLinkedAt = (
  unipileAccountId: string,
): Promise<void> =>
  kv.set(
    getLinkedinUnipileAccountLinkedAtKey(unipileAccountId),
    new Date().toISOString(),
  );

export const getLinkedinUnipileAccountLinkedAt = (
  unipileAccountId: string,
): Promise<string | null> =>
  kv.get<string>(getLinkedinUnipileAccountLinkedAtKey(unipileAccountId));

export const deleteLinkedinUnipileAccountLinkedAt = async (
  unipileAccountId: string,
): Promise<void> => {
  await kv.delete(getLinkedinUnipileAccountLinkedAtKey(unipileAccountId));
};
