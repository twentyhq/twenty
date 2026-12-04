import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  type StartAppConversationPayload,
  type StartAppConversationResult,
} from 'twenty-sdk/logic-function';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_START_CONVERSATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildLinkedinProfileHandle } from 'src/logic-functions/utils/build-linkedin-profile-handle.util';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { findPersonLinkedinUrl } from 'src/logic-functions/utils/find-person-linkedin-url.util';
import { getLinkedinProfileIdentifier } from 'src/logic-functions/utils/get-linkedin-profile-identifier.util';
import { markLinkedinChatStartedInTwenty } from 'src/logic-functions/utils/mark-linkedin-chat-started-in-twenty.util';
import { findUnipileUserChatId } from 'src/unipile/utils/find-unipile-user-chat-id.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';
import { startUnipileChat } from 'src/unipile/utils/start-unipile-chat.util';

const findRecipientProfileIdentifier = async ({
  personId,
  handle,
}: StartAppConversationPayload['recipients'][number]): Promise<string | null> =>
  getLinkedinProfileIdentifier(handle ?? '') ??
  getLinkedinProfileIdentifier((await findPersonLinkedinUrl(personId)) ?? '');

const sendFirstLinkedinMessage = async ({
  unipileAccountId,
  userId,
  text,
}: {
  unipileAccountId: string;
  userId: string;
  text: string;
}): Promise<{ chatId: string; messageId: string }> => {
  const existingChatId = await findUnipileUserChatId({
    accountId: unipileAccountId,
    userId,
  });

  // Unipile only starts chats that do not exist yet
  if (!isNonEmptyString(existingChatId)) {
    return startUnipileChat({ accountId: unipileAccountId, userId, text });
  }

  const messageId = await sendUnipileChatMessage({
    accountId: unipileAccountId,
    chatId: existingChatId,
    text,
    attachments: [],
  });

  return { chatId: existingChatId, messageId };
};

export const linkedinStartConversationHandler = async ({
  connectedAccountId,
  text,
  recipients,
}: StartAppConversationPayload): Promise<StartAppConversationResult> => {
  const [recipient] = recipients;

  if (recipients.length !== 1) {
    throw new Error(
      `A LinkedIn conversation is started with one person, got ${recipients.length}`,
    );
  }

  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `LinkedIn connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const profileIdentifier = await findRecipientProfileIdentifier(recipient);

  if (!isNonEmptyString(profileIdentifier)) {
    throw new Error(
      `Person ${recipient.personId} has no LinkedIn profile URL to start a conversation with`,
    );
  }

  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const user = await getUnipileUser({
    accountId: unipileAccountId,
    userId: profileIdentifier,
  });

  const { chatId, messageId } = await sendFirstLinkedinMessage({
    unipileAccountId,
    userId: user.id,
    text,
  });

  await markLinkedinChatStartedInTwenty({ connectedAccountId, chatId });

  return {
    externalId: messageId,
    threadExternalId: chatId,
    recipients: [
      {
        personId: recipient.personId,
        handle: buildLinkedinProfileHandle(user),
      },
    ],
  };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_START_CONVERSATION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-start-conversation',
  description:
    'Starts a LinkedIn conversation with a person from Twenty by sending them a first message through Unipile.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  handler: linkedinStartConversationHandler,
});
