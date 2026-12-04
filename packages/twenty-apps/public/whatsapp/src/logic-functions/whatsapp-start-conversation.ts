import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  type StartAppConversationPayload,
  type StartAppConversationResult,
} from 'twenty-sdk/logic-function';

import { WHATSAPP_HISTORY_IMPORT_DEBOUNCE_MILLISECONDS } from 'src/constants/whatsapp-history-import-debounce-milliseconds.constant';
import { WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/whatsapp-send-message-timeout-seconds.constant';
import { WHATSAPP_START_CONVERSATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { assertWhatsappChatCanBeSelectedOrThrow } from 'src/logic-functions/utils/assert-whatsapp-chat-can-be-selected-or-throw.util';
import { findPersonWhatsappPhone } from 'src/logic-functions/utils/find-person-whatsapp-phone.util';
import {
  getWhatsappPhoneHandleFromNumber,
  toWhatsappPhoneJid,
} from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';
import { getWhatsappSettings } from 'src/logic-functions/utils/get-whatsapp-settings.util';
import { restartWhatsappHistoryImport } from 'src/logic-functions/utils/restart-whatsapp-history-import.util';
import { selectWhatsappChat } from 'src/logic-functions/utils/select-whatsapp-chat.util';
import { findUnipileUserChatId } from 'src/unipile/utils/find-unipile-user-chat-id.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';
import { startUnipileChat } from 'src/unipile/utils/start-unipile-chat.util';

const findRecipientPhoneHandle = async ({
  personId,
  handle,
}: StartAppConversationPayload['recipients'][number]): Promise<
  string | undefined
> =>
  getWhatsappPhoneHandleFromNumber(handle ?? undefined) ??
  getWhatsappPhoneHandleFromNumber(
    (await findPersonWhatsappPhone(personId)) ?? undefined,
  );

const sendFirstWhatsappMessage = async ({
  unipileAccountId,
  existingChatId,
  userId,
  text,
}: {
  unipileAccountId: string;
  existingChatId: string | null;
  userId: string;
  text: string;
}): Promise<{ chatId: string; messageId: string }> => {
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

// Never throws as the message is sent
const importExistingWhatsappChatHistory = async ({
  connectedAccountId,
  chatId,
}: {
  connectedAccountId: string;
  chatId: string;
}): Promise<void> => {
  try {
    await restartWhatsappHistoryImport({
      connectedAccountId,
      settings: await getWhatsappSettings(connectedAccountId),
      delayMs: WHATSAPP_HISTORY_IMPORT_DEBOUNCE_MILLISECONDS,
    });
  } catch (error) {
    console.error(
      `[whatsapp] history of chat ${chatId} not imported: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};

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

  const userId = toWhatsappPhoneJid(phoneHandle);

  const existingChatId = await findUnipileUserChatId({
    accountId: unipileAccountId,
    userId,
  });

  // Checked before sending: a chat that cannot be selected would drop its replies
  await assertWhatsappChatCanBeSelectedOrThrow({
    connectedAccountId,
    existingChatId,
  });

  const { chatId, messageId } = await sendFirstWhatsappMessage({
    unipileAccountId,
    existingChatId,
    userId,
    text,
  });

  const isChatNewlySelected = await selectWhatsappChat({
    connectedAccountId,
    chat: { id: chatId, name: recipient.displayName ?? phoneHandle },
  });

  // Like a chat picked in the settings, an existing chat brings its history along
  if (isChatNewlySelected && isNonEmptyString(existingChatId)) {
    await importExistingWhatsappChatHistory({ connectedAccountId, chatId });
  }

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
