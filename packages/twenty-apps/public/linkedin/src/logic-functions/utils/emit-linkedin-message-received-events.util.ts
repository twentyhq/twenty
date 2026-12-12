import {
  type IngestMessage,
  type IngestedMessage,
  emitEvent,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_MESSAGE_RECEIVED_EVENTS_BUDGET_MILLISECONDS } from 'src/constants/linkedin-message-received-events-budget-milliseconds.constant';
import { LINKEDIN_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { getLinkedinProfileIdentifier } from 'src/logic-functions/utils/get-linkedin-profile-identifier.util';

// emitEvent takes no abort signal: a request that stalls is left behind
const rejectAt = (
  deadlineAtMs: number,
): Promise<never> & { cancel: () => void } => {
  let timeout: ReturnType<typeof setTimeout> | undefined;

  return Object.assign(
    new Promise<never>((_resolve, reject) => {
      timeout = setTimeout(
        () => reject(new Error('Timed out')),
        Math.max(deadlineAtMs - Date.now(), 0),
      );
    }),
    { cancel: () => clearTimeout(timeout) },
  );
};

export const emitLinkedinMessageReceivedEvents = async ({
  connectedAccountId,
  accountProfileUrl,
  receivedMessages,
  ingestedMessages,
}: {
  connectedAccountId: string;
  accountProfileUrl: string;
  receivedMessages: Pick<
    IngestMessage,
    'externalId' | 'receivedAt' | 'participants'
  >[];
  ingestedMessages: Pick<
    IngestedMessage,
    'externalId' | 'messageId' | 'messageThreadId'
  >[];
}): Promise<void> => {
  const accountProfileHandle = getLinkedinProfileIdentifier(accountProfileUrl);
  const deadlineAtMs =
    Date.now() + LINKEDIN_MESSAGE_RECEIVED_EVENTS_BUDGET_MILLISECONDS;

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

    if (Date.now() >= deadlineAtMs) {
      console.error(
        '[linkedin] ran out of time to emit the remaining message received events',
      );

      return;
    }

    const senderHandle = getLinkedinProfileIdentifier(sender.handle);
    const timeout = rejectAt(deadlineAtMs);

    try {
      await Promise.race([
        timeout,
        emitEvent({
          eventUniversalIdentifier:
            LINKEDIN_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
          // Webhook retries and repeated imports ingest a message again: a stable id runs each workflow once
          id: `linkedin-message-received.${connectedAccountId}.${ingestedMessage.messageId}`,
          properties: {
            connectedAccountId,
            accountProfileUrl,
            ...(isDefined(accountProfileHandle)
              ? { accountProfileHandle }
              : {}),
            messageId: ingestedMessage.messageId,
            messageThreadId: ingestedMessage.messageThreadId,
            ...(isDefined(sender.personId)
              ? { senderPersonId: sender.personId }
              : {}),
            senderProfileUrl: sender.handle,
            ...(isDefined(senderHandle) ? { senderHandle } : {}),
            receivedAt: receivedMessage.receivedAt.toISOString(),
          },
        }),
      ]);
    } catch (error) {
      // Syncing messages must not depend on the workflows listening to them
      console.error(
        `[linkedin] could not emit the message received event of message ${ingestedMessage.messageId}`,
        error,
      );
    } finally {
      timeout.cancel();
    }
  }
};
