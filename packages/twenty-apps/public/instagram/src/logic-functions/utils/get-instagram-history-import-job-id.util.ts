import { createHash } from 'node:crypto';

import { type InstagramHistoryImportChatJob } from 'src/logic-functions/types/instagram-history-import-chat-job.type';

const INSTAGRAM_CHAT_ID_HASH_LENGTH = 32;

export const getInstagramPlanHistoryImportJobId = ({
  runId,
  continuationIndex = 0,
}: {
  runId: string;
  continuationIndex?: number;
}): string => `instagram-history-plan-${runId}-${continuationIndex}`;

// Job ids only accept [\w.-] up to 128 characters, which Unipile chat ids do not respect
export const getInstagramChatJobIdSegment = (chatId: string): string =>
  createHash('sha256')
    .update(chatId)
    .digest('hex')
    .slice(0, INSTAGRAM_CHAT_ID_HASH_LENGTH);

export const getInstagramHistoryImportChatJobId = ({
  kind,
  payload,
}: InstagramHistoryImportChatJob): string => {
  const { runId, chat, attempt = 0 } = payload;
  const chatSegment = getInstagramChatJobIdSegment(chat.id);

  return kind === 'CONTACTS'
    ? `instagram-history-contacts-${runId}-${chatSegment}-${attempt}`
    : `instagram-history-messages-${runId}-${chatSegment}-${payload.pageIndex}-${attempt}`;
};
