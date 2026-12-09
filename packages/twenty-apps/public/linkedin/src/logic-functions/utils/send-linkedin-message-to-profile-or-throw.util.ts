import { isNonEmptyString } from '@sniptt/guards';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { findUnipileUserChatId } from 'src/unipile/utils/find-unipile-user-chat-id.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';

export const sendLinkedinMessageToProfileOrThrow = async ({
  unipileAccountId,
  profileIdentifier,
  text,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  profileIdentifier: string;
  text: string;
  deadlineAtMs: number;
}): Promise<{ chatId: string; messageId: string }> => {
  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const user = await getUnipileUser({
    accountId: unipileAccountId,
    userId: profileIdentifier,
    deadlineAtMs,
  });
  const chatId = await findUnipileUserChatId({
    accountId: unipileAccountId,
    userId: user.id,
    deadlineAtMs,
  });

  if (!isNonEmptyString(chatId)) {
    throw new Error(
      'No existing LinkedIn conversation with this profile. Start the conversation on LinkedIn first.',
    );
  }

  const messageId = await sendUnipileChatMessage({
    accountId: unipileAccountId,
    chatId,
    text,
    attachments: [],
  });

  return { chatId, messageId };
};
