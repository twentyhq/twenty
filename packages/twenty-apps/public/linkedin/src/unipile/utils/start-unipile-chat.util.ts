import { isNonEmptyString } from '@sniptt/guards';
import { UnipileMessaging } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const startUnipileChat = async ({
  accountId,
  userId,
  text,
  isInmail = false,
}: {
  accountId: string;
  userId: string;
  text: string;
  isInmail?: boolean;
}): Promise<{ chatId: string; messageId: string }> => {
  const { data } = await requestUnipile(
    'start chat',
    () =>
      new UnipileMessaging().startChat({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId },
        body: {
          text,
          users_ids: userId,
          ...(isInmail && {
            specifics: { linkedin: { classic: { inmail: true } } },
          }),
        },
      }),
    { deadlineAtMs: Date.now() },
  );

  const [messageId] = [data.message_id].flat();

  if (!isNonEmptyString(messageId)) {
    throw new Error(
      `Unipile started chat ${data.chat_id} but returned no message id`,
    );
  }

  return { chatId: data.chat_id, messageId };
};
