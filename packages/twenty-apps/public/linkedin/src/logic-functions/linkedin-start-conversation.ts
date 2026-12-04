import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  type StartAppConversationPayload,
  type StartAppConversationResult,
} from 'twenty-sdk/logic-function';

import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_START_CONVERSATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildLinkedinProfileHandle } from 'src/logic-functions/utils/build-linkedin-profile-handle.util';
import { findPersonLinkedinUrl } from 'src/logic-functions/utils/find-person-linkedin-url.util';
import { getLinkedinProfileIdentifier } from 'src/logic-functions/utils/get-linkedin-profile-identifier.util';
import { sendLinkedinMessageToProfile } from 'src/logic-functions/utils/send-linkedin-message-to-profile.util';

const findRecipientProfileIdentifier = async ({
  personId,
  handle,
}: StartAppConversationPayload['recipients'][number]): Promise<string | null> =>
  getLinkedinProfileIdentifier(handle ?? '') ??
  getLinkedinProfileIdentifier((await findPersonLinkedinUrl(personId)) ?? '');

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

  const { chatId, messageId, user } = await sendLinkedinMessageToProfile({
    connectedAccountId,
    unipileAccountId,
    profileIdentifier,
    chatName: recipient.displayName,
    text,
  });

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
