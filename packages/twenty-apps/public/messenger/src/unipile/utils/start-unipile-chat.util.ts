import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { UnipileMessaging } from '@unipile/sdk';

import { type UnipileOutgoingAttachment } from 'src/unipile/types/unipile-outgoing-attachment.type';
import { buildUnipileMultipartBody } from 'src/unipile/utils/build-unipile-multipart-body.util';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const startUnipileChat = async ({
  accountId,
  userId,
  text,
  attachments = [],
  deadlineAtMs,
}: {
  accountId: string;
  userId: string;
  text: string;
  attachments?: UnipileOutgoingAttachment[];
  deadlineAtMs: number;
}): Promise<{ chatId: string; messageId: string | null }> => {
  const { data } = await requestUnipile(
    'start chat',
    () =>
      new UnipileMessaging().startChat({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId },
        body: {
          text,
          users_ids: userId,
        },
        // Same multipart form as sendUnipileChatMessage, for files past ~1MB
        ...(isNonEmptyArray(attachments) && {
          bodySerializer: () =>
            buildUnipileMultipartBody({
              fields: [
                ['text', text],
                ['users_ids', userId],
              ],
              attachments,
            }),
          headers: { 'Content-Type': null },
        }),
      }),
    { deadlineAtMs },
  );

  const [messageId] = [data.message_id].flat();

  return {
    chatId: data.chat_id,
    messageId: isNonEmptyString(messageId) ? messageId : null,
  };
};
