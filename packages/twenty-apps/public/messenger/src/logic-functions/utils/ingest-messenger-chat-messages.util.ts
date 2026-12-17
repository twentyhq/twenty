import {
  type AppMessageChannel,
  type IngestedMessage,
  ingestMessages,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INGEST_MESSAGES_MAX_BATCH_SIZE } from 'src/constants/messenger-messaging.constant';
import { type MessengerAttachmentDownloadBudget } from 'src/logic-functions/types/messenger-attachment-download-budget.type';
import { type MessengerCounterpart } from 'src/logic-functions/types/messenger-counterpart.type';
import { type MessengerIngestResult } from 'src/logic-functions/types/messenger-ingest-result.type';
import { type MessengerIngestedMessage } from 'src/logic-functions/types/messenger-ingested-message.type';
import { buildMessengerChatSubject } from 'src/logic-functions/utils/build-messenger-chat-subject.util';
import { importMessengerMessageAttachments } from 'src/logic-functions/utils/import-messenger-message-attachments.util';
import { limitMessengerMessageParticipants } from 'src/logic-functions/utils/limit-messenger-message-participants.util';
import { mapMessengerMessages } from 'src/logic-functions/utils/map-messenger-messages.util';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';

export const ingestMessengerChatMessages = async ({
  unipileAccountId,
  attachmentDeadlineAtMs,
  attachmentDownloadBudget,
  channel,
  chat,
  counterparts,
  personIdByHandle,
  messages,
}: {
  unipileAccountId: string;
  attachmentDeadlineAtMs: number;
  attachmentDownloadBudget?: MessengerAttachmentDownloadBudget;
  channel: Pick<AppMessageChannel, 'id' | 'handle'>;
  chat: UnipileChat;
  counterparts: MessengerCounterpart[];
  personIdByHandle: Map<string, string>;
  messages: UnipileMessage[];
}): Promise<
  Pick<
    MessengerIngestResult,
    'ingestedMessageCount' | 'importedAttachmentCount'
  > & { ingestedMessages: MessengerIngestedMessage[] }
> => {
  const mappedMessages = mapMessengerMessages({
    messages,
    channelHandle: channel.handle,
    counterparts,
  });
  const subject = buildMessengerChatSubject(chat);
  const ingestMessagesInput = mappedMessages.map(({ ingestMessage }) => ({
    ...ingestMessage,
    subject,
    participants: limitMessengerMessageParticipants({
      channelHandle: channel.handle,
      participants: ingestMessage.participants.map((participant) => {
        const personId = personIdByHandle.get(participant.handle);

        return isDefined(personId) ? { ...participant, personId } : participant;
      }),
    }),
  }));

  const ingestedMessages: IngestedMessage[] = [];

  for (
    let batchStart = 0;
    batchStart < ingestMessagesInput.length;
    batchStart += INGEST_MESSAGES_MAX_BATCH_SIZE
  ) {
    ingestedMessages.push(
      ...(await ingestMessages({
        messageChannelId: channel.id,
        messages: ingestMessagesInput.slice(
          batchStart,
          batchStart + INGEST_MESSAGES_MAX_BATCH_SIZE,
        ),
      })),
    );
  }

  const messageExternalIdsToAttach = new Set(
    ingestedMessages
      .filter((ingestedMessage) => !ingestedMessage.hasAttachments)
      .map((ingestedMessage) => ingestedMessage.externalId),
  );

  const importedAttachmentCount = await importMessengerMessageAttachments({
    unipileAccountId,
    messages: mappedMessages
      .map(({ message }) => message)
      .filter((message) => messageExternalIdsToAttach.has(message.id)),
    deadlineAtMs: attachmentDeadlineAtMs,
    downloadBudget: attachmentDownloadBudget,
    onMessageAttachments: async ({ messageExternalId, attachments }) => {
      const ingestMessage = ingestMessagesInput.find(
        (message) => message.externalId === messageExternalId,
      );

      if (!isDefined(ingestMessage)) {
        return;
      }

      await ingestMessages({
        messageChannelId: channel.id,
        messages: [{ ...ingestMessage, attachments }],
      });
    },
  });

  return {
    ingestedMessageCount: ingestMessagesInput.length,
    importedAttachmentCount,
    ingestedMessages: ingestedMessages.flatMap(
      ({ externalId, messageId, messageThreadId }) => {
        const ingestMessage = ingestMessagesInput.find(
          (message) => message.externalId === externalId,
        );
        const sender = ingestMessage?.participants.find(
          ({ role }) => role === 'FROM',
        );

        if (!isDefined(ingestMessage) || !isDefined(sender)) {
          return [];
        }

        return [
          {
            externalId,
            messageId,
            messageThreadId,
            senderHandle: sender.handle,
            ...(isDefined(sender.personId)
              ? { senderPersonId: sender.personId }
              : {}),
            receivedAt: ingestMessage.receivedAt,
          },
        ];
      },
    ),
  };
};
