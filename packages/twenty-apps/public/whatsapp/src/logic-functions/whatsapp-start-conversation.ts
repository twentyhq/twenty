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
import { getWhatsappPhoneHandleFromNumber } from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';
import { sendWhatsappMessageToPhone } from 'src/logic-functions/utils/send-whatsapp-message-to-phone.util';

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

  const { chatId, messageId } = await sendWhatsappMessageToPhone({
    connectedAccountId,
    unipileAccountId,
    phoneHandle,
    chatName: recipient.displayName,
    text,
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
