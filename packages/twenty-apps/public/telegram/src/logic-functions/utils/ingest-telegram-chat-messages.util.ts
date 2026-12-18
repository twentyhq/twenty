import {
  type AppMessageChannel,
  type IngestedMessage,
  ingestMessages,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INGEST_MESSAGES_MAX_BATCH_SIZE } from 'src/constants/telegram-sync';
import { type TelegramAttachmentDownloadBudget } from 'src/logic-functions/types/telegram-attachment-download-budget.type';
import { type TelegramCounterpart } from 'src/logic-functions/types/telegram-counterpart.type';
import { type TelegramIngestResult } from 'src/logic-functions/types/telegram-ingest-result.type';
import { type TelegramIngestedMessage } from 'src/logic-functions/types/telegram-ingested-message.type';
import { buildTelegramChatSubject } from 'src/logic-functions/utils/build-telegram-chat-subject.util';
import { importTelegramMessageAttachments } from 'src/logic-functions/utils/import-telegram-message-attachments.util';
import { limitTelegramMessageParticipants } from 'src/logic-functions/utils/limit-telegram-message-participants.util';
import { mapTelegramMessages } from 'src/logic-functions/utils/map-telegram-messages.util';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';

export const ingestTelegramChatMessages = async ({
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
  attachmentDownloadBudget?: TelegramAttachmentDownloadBudget;
  channel: Pick<AppMessageChannel, 'id' | 'handle'>;
  chat: UnipileChat;
  counterparts: TelegramCounterpart[];
  personIdByHandle: Map<string, string>;
  messages: UnipileMessage[];
}): Promise<
  Pick<
    TelegramIngestResult,
    'ingestedMessageCount' | 'importedAttachmentCount'
  > & { ingestedMessages: TelegramIngestedMessage[] }
> => {
  const mappedMessages = mapTelegramMessages({
    messages,
    channelHandle: channel.handle,
    counterparts,
  });
  const subject = buildTelegramChatSubject(chat);
  const ingestMessagesInput = mappedMessages.map(({ ingestMessage }) => ({
    ...ingestMessage,
    subject,
    participants: limitTelegramMessageParticipants({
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

  const importedAttachmentCount = await importTelegramMessageAttachments({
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
