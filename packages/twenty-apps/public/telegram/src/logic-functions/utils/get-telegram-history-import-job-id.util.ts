import { createHash } from 'node:crypto';

import { type TelegramHistoryImportChatJob } from 'src/logic-functions/types/telegram-history-import-chat-job.type';

const TELEGRAM_CHAT_ID_HASH_LENGTH = 32;

export const getTelegramPlanHistoryImportJobId = ({
  runId,
  continuationIndex = 0,
}: {
  runId: string;
  continuationIndex?: number;
}): string => `telegram-history-plan-${runId}-${continuationIndex}`;

// Job ids only accept [\w.-] up to 128 characters, which Unipile chat ids do not respect
export const getTelegramChatJobIdSegment = (chatId: string): string =>
  createHash('sha256')
    .update(chatId)
    .digest('hex')
    .slice(0, TELEGRAM_CHAT_ID_HASH_LENGTH);

export const getTelegramHistoryImportChatJobId = ({
  kind,
  payload,
}: TelegramHistoryImportChatJob): string => {
  const { runId, chat, attempt = 0 } = payload;
  const chatSegment = getTelegramChatJobIdSegment(chat.id);

  return kind === 'CONTACTS'
    ? `telegram-history-contacts-${runId}-${chatSegment}-${attempt}`
    : `telegram-history-messages-${runId}-${chatSegment}-${payload.pageIndex}-${attempt}`;
};
