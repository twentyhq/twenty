import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { UnipileMessaging } from '@unipile/sdk';

import { type UnipileOutgoingAttachment } from 'src/unipile/types/unipile-outgoing-attachment.type';
import { buildUnipileMultipartBody } from 'src/unipile/utils/build-unipile-multipart-body.util';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const startUnipileChat = async ({
  accountId,
  userIds,
  name,
  text,
  attachments = [],
  deadlineAtMs,
}: {
  accountId: string;
  // A single id starts a 1:1 chat, an array starts a group
  userIds: string | string[];
  name?: string;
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
          users_ids: userIds,
          ...(isNonEmptyString(name) ? { name } : {}),
        },
        // Same multipart form as sendUnipileChatMessage, for files past ~1MB
        ...(isNonEmptyArray(attachments) && {
          bodySerializer: () =>
            buildUnipileMultipartBody({
              fields: [
                ['text', text],
                ...[userIds]
                  .flat()
                  .map((userId, index): [string, string] => [
                    Array.isArray(userIds)
                      ? `users_ids[${index}]`
                      : 'users_ids',
                    userId,
                  ]),
                ...(isNonEmptyString(name)
                  ? [['name', name] satisfies [string, string]]
                  : []),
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
