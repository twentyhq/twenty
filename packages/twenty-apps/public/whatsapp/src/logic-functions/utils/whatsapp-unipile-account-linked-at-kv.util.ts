import { kv } from 'twenty-sdk/logic-function';

const getWhatsappUnipileAccountLinkedAtKey = (unipileAccountId: string) =>
  `whatsapp-unipile-account-linked-at:${unipileAccountId}`;

export const recordWhatsappUnipileAccountLinkedAt = (
  unipileAccountId: string,
): Promise<void> =>
  kv.set(
    getWhatsappUnipileAccountLinkedAtKey(unipileAccountId),
    new Date().toISOString(),
  );

export const getWhatsappUnipileAccountLinkedAt = (
  unipileAccountId: string,
): Promise<string | null> =>
  kv.get<string>(getWhatsappUnipileAccountLinkedAtKey(unipileAccountId));

export const deleteWhatsappUnipileAccountLinkedAt = async (
  unipileAccountId: string,
): Promise<void> => {
  await kv.delete(getWhatsappUnipileAccountLinkedAtKey(unipileAccountId));
};
