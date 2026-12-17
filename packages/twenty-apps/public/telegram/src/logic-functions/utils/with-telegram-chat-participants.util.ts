import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { listUnipileChatParticipants } from 'src/unipile/utils/list-unipile-chat-participants.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

// Unipile lists Telegram chats with the other user's id only, and does not always return group members
export const withTelegramChatParticipants = async ({
  unipileAccountId,
  chat,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  chat: UnipileChat;
  deadlineAtMs?: number;
}): Promise<UnipileChat> => {
  if (chat.is_group) {
    return isNonEmptyArray(chat.participants)
      ? chat
      : {
          ...chat,
          participants: await listUnipileChatParticipants({
            accountId: unipileAccountId,
            chatId: chat.id,
            deadlineAtMs,
          }),
        };
  }

  if (isDefined(chat.user) || !isNonEmptyString(chat.user_id)) {
    return chat;
  }

  const userId = chat.user_id;
  const user = await getUnipileUser({
    accountId: unipileAccountId,
    userId,
    deadlineAtMs,
  }).catch((error: unknown) => {
    if (error instanceof UnipileRateLimitError) {
      throw error;
    }

    console.warn(
      `[telegram] chat ${chat.id}: user ${userId} not fetched, matched on its id: ${error instanceof Error ? error.message : String(error)}`,
    );

    return { id: userId, display_name: chat.name };
  });

  return { ...chat, user };
};
