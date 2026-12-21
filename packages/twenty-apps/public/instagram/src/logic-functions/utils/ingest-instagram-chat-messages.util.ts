import {
  type AppMessageChannel,
  type IngestedMessage,
  ingestMessages,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INGEST_MESSAGES_MAX_BATCH_SIZE } from 'src/constants/instagram-messaging.constant';
import { type InstagramAttachmentDownloadBudget } from 'src/logic-functions/types/instagram-attachment-download-budget.type';
import { type InstagramCounterpart } from 'src/logic-functions/types/instagram-counterpart.type';
import { type InstagramIngestResult } from 'src/logic-functions/types/instagram-ingest-result.type';
import { type InstagramIngestedMessage } from 'src/logic-functions/types/instagram-ingested-message.type';
import { buildInstagramChatSubject } from 'src/logic-functions/utils/build-instagram-chat-subject.util';
import { importInstagramMessageAttachments } from 'src/logic-functions/utils/import-instagram-message-attachments.util';
import { limitInstagramMessageParticipants } from 'src/logic-functions/utils/limit-instagram-message-participants.util';
import { mapInstagramMessages } from 'src/logic-functions/utils/map-instagram-messages.util';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';

export const ingestInstagramChatMessages = async ({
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
  attachmentDownloadBudget?: InstagramAttachmentDownloadBudget;
  channel: Pick<AppMessageChannel, 'id' | 'handle'>;
  chat: UnipileChat;
  counterparts: InstagramCounterpart[];
  personIdByHandle: Map<string, string>;
  messages: UnipileMessage[];
}): Promise<
  Pick<
    InstagramIngestResult,
    'ingestedMessageCount' | 'importedAttachmentCount'
  > & { ingestedMessages: InstagramIngestedMessage[] }
> => {
  const mappedMessages = mapInstagramMessages({
    messages,
    channelHandle: channel.handle,
    counterparts,
  });
  const subject = buildInstagramChatSubject(chat);
  const ingestMessagesInput = mappedMessages.map(({ ingestMessage }) => ({
    ...ingestMessage,
    subject,
    participants: limitInstagramMessageParticipants({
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

  const importedAttachmentCount = await importInstagramMessageAttachments({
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
