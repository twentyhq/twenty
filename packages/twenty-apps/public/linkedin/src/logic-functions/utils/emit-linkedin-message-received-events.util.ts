import {
  type IngestMessage,
  type IngestedMessage,
  emitEvent,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const emitLinkedinMessageReceivedEvents = async ({
  connectedAccountId,
  receivedMessages,
  ingestedMessages,
}: {
  connectedAccountId: string;
  receivedMessages: Pick<
    IngestMessage,
    'externalId' | 'receivedAt' | 'participants'
  >[];
  ingestedMessages: Pick<
    IngestedMessage,
    'externalId' | 'messageId' | 'messageThreadId'
  >[];
}): Promise<void> => {
  for (const receivedMessage of receivedMessages) {
    const ingestedMessage = ingestedMessages.find(
      ({ externalId }) => externalId === receivedMessage.externalId,
    );
    const sender = receivedMessage.participants.find(
      ({ role }) => role === 'FROM',
    );

    if (!isDefined(ingestedMessage) || !isDefined(sender)) {
      continue;
    }

    try {
      await emitEvent({
        eventUniversalIdentifier:
          LINKEDIN_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
        // Webhook retries and repeated imports ingest a message again: a stable id runs each workflow once
        id: `linkedin-message-received.${connectedAccountId}.${ingestedMessage.messageId}`,
        properties: {
          connectedAccountId,
          messageId: ingestedMessage.messageId,
          messageThreadId: ingestedMessage.messageThreadId,
          ...(isDefined(sender.personId)
            ? { senderPersonId: sender.personId }
            : {}),
          senderProfileUrl: sender.handle,
          receivedAt: receivedMessage.receivedAt.toISOString(),
        },
      });
    } catch (error) {
      // Syncing messages must not depend on the workflows listening to them
      console.error(
        `[linkedin] could not emit the message received event of message ${ingestedMessage.messageId}`,
        error,
      );
    }
  }
};
