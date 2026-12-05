import { isNonEmptyString } from '@sniptt/guards';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { assertLinkedinChatCanBeSelectedOrThrow } from 'src/logic-functions/utils/assert-linkedin-chat-can-be-selected-or-throw.util';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { selectLinkedinChat } from 'src/logic-functions/utils/select-linkedin-chat.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';
import { findUnipileUserChatId } from 'src/unipile/utils/find-unipile-user-chat-id.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';
import { startUnipileChat } from 'src/unipile/utils/start-unipile-chat.util';

const sendFirstLinkedinMessage = async ({
  unipileAccountId,
  existingChatId,
  userId,
  text,
  isInmail,
}: {
  unipileAccountId: string;
  existingChatId: string | null;
  userId: string;
  text: string;
  isInmail?: boolean;
}): Promise<{ chatId: string; messageId: string }> => {
  // Unipile only starts chats that do not exist yet
  if (!isNonEmptyString(existingChatId)) {
    return startUnipileChat({
      accountId: unipileAccountId,
      userId,
      text,
      isInmail,
    });
  }

  const messageId = await sendUnipileChatMessage({
    accountId: unipileAccountId,
    chatId: existingChatId,
    text,
    attachments: [],
  });

  return { chatId: existingChatId, messageId };
};

export const sendLinkedinMessageToProfile = async ({
  connectedAccountId,
  unipileAccountId,
  profileIdentifier,
  chatName,
  text,
  isInmail,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  profileIdentifier: string;
  chatName?: string | null;
  text: string;
  isInmail?: boolean;
}): Promise<{ chatId: string; messageId: string; user: UnipileUser }> => {
  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const user = await getUnipileUser({
    accountId: unipileAccountId,
    userId: profileIdentifier,
  });

  const existingChatId = await findUnipileUserChatId({
    accountId: unipileAccountId,
    userId: user.id,
  });

  // Checked before sending: a chat that cannot be selected would drop its replies
  await assertLinkedinChatCanBeSelectedOrThrow({
    connectedAccountId,
    existingChatId,
  });

  const { chatId, messageId } = await sendFirstLinkedinMessage({
    unipileAccountId,
    existingChatId,
    userId: user.id,
    text,
    isInmail,
  });

  await selectLinkedinChat({
    connectedAccountId,
    chat: { id: chatId, name: chatName ?? user.display_name },
  });

  return { chatId, messageId, user };
};
