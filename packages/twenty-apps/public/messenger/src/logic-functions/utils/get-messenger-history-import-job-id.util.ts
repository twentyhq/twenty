import { createHash } from 'node:crypto';

import { type MessengerHistoryImportChatJob } from 'src/logic-functions/types/messenger-history-import-chat-job.type';

const MESSENGER_CHAT_ID_HASH_LENGTH = 32;

export const getMessengerPlanHistoryImportJobId = ({
  runId,
  continuationIndex = 0,
}: {
  runId: string;
  continuationIndex?: number;
}): string => `messenger-history-plan-${runId}-${continuationIndex}`;

// Job ids only accept [\w.-] up to 128 characters, which Unipile chat ids do not respect
export const getMessengerChatJobIdSegment = (chatId: string): string =>
  createHash('sha256')
    .update(chatId)
    .digest('hex')
    .slice(0, MESSENGER_CHAT_ID_HASH_LENGTH);

export const getMessengerHistoryImportChatJobId = ({
  kind,
  payload,
}: MessengerHistoryImportChatJob): string => {
  const { runId, chat, attempt = 0 } = payload;
  const chatSegment = getMessengerChatJobIdSegment(chat.id);

  return kind === 'CONTACTS'
    ? `messenger-history-contacts-${runId}-${chatSegment}-${attempt}`
    : `messenger-history-messages-${runId}-${chatSegment}-${payload.pageIndex}-${attempt}`;
};
