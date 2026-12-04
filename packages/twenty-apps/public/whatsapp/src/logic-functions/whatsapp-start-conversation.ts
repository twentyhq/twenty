import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  type StartAppConversationPayload,
  type StartAppConversationResult,
} from 'twenty-sdk/logic-function';

import { WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/whatsapp-send-message-timeout-seconds.constant';
import { WHATSAPP_START_CONVERSATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findPersonWhatsappPhone } from 'src/logic-functions/utils/find-person-whatsapp-phone.util';
import { getWhatsappPhoneHandle } from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';
import { selectWhatsappChat } from 'src/logic-functions/utils/select-whatsapp-chat.util';
import { findUnipileUserChatId } from 'src/unipile/utils/find-unipile-user-chat-id.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';
import { startUnipileChat } from 'src/unipile/utils/start-unipile-chat.util';

const toPhoneHandle = (phone: string | null): string | undefined =>
  isNonEmptyString(phone)
    ? getWhatsappPhoneHandle({ id: '', public_identifier: phone })
    : undefined;

const findRecipientPhoneHandle = async ({
  personId,
  handle,
}: StartAppConversationPayload['recipients'][number]): Promise<
  string | undefined
> =>
  toPhoneHandle(handle) ??
  toPhoneHandle(await findPersonWhatsappPhone(personId));

export const whatsappStartConversationHandler = async ({
  connectedAccountId,
  text,
  recipients,
}: StartAppConversationPayload): Promise<StartAppConversationResult> => {
  const [recipient] = recipients;

  if (recipients.length !== 1) {
    throw new Error(
      `A WhatsApp conversation is started with one person, got ${recipients.length}`,
    );
  }

  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `WhatsApp connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const phoneHandle = await findRecipientPhoneHandle(recipient);

  if (!isNonEmptyString(phoneHandle)) {
    throw new Error(
      `Person ${recipient.personId} has no international phone number to start a WhatsApp conversation with`,
    );
  }

  const userId = `${phoneHandle.slice(1)}@s.whatsapp.net`;

  const existingChatId = await findUnipileUserChatId({
    accountId: unipileAccountId,
    userId,
  });

  // Unipile only starts chats that do not exist yet
  const { chatId, messageId } = isNonEmptyString(existingChatId)
    ? {
        chatId: existingChatId,
        messageId: await sendUnipileChatMessage({
          accountId: unipileAccountId,
          chatId: existingChatId,
          text,
          attachments: [],
        }),
      }
    : await startUnipileChat({ accountId: unipileAccountId, userId, text });

  // Otherwise a SELECTED import policy would drop the replies
  await selectWhatsappChat({
    connectedAccountId,
    chat: { id: chatId, name: recipient.displayName ?? phoneHandle },
  });

  return {
    externalId: messageId,
    threadExternalId: chatId,
    recipients: [{ personId: recipient.personId, handle: phoneHandle }],
  };
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_START_CONVERSATION_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-start-conversation',
  description:
    'Starts a WhatsApp conversation with a person from Twenty by sending them a first message through Unipile.',
  timeoutSeconds: WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS,
  handler: whatsappStartConversationHandler,
});
