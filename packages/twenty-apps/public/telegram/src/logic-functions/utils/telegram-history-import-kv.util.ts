import { kv } from 'twenty-sdk/logic-function';

import { type TelegramHistoryImportChatProgress } from 'src/logic-functions/types/telegram-history-import-chat-progress.type';
import { type TelegramHistoryImportPlanning } from 'src/logic-functions/types/telegram-history-import-planning.type';
import { type TelegramLegacyHistoryImportPlanning } from 'src/logic-functions/types/telegram-legacy-history-import-planning.type';

type TelegramHistoryImportRun = { connectedAccountId: string; runId: string };

type TelegramHistoryImportChat = TelegramHistoryImportRun & { chatId: string };

const getPlanningKey = ({
  connectedAccountId,
  runId,
}: TelegramHistoryImportRun): string =>
  `telegram-history-import-planning:${connectedAccountId}:${runId}`;

const getChatProgressKey = ({
  connectedAccountId,
  runId,
  chatId,
}: TelegramHistoryImportChat): string =>
  `telegram-history-import-chat:${connectedAccountId}:${runId}:${chatId}`;

export const getTelegramHistoryImportPlanning = async (
  run: TelegramHistoryImportRun,
): Promise<TelegramHistoryImportPlanning> =>
  (await kv.get<TelegramHistoryImportPlanning>(getPlanningKey(run))) ?? {};

export const saveTelegramHistoryImportPlanning = ({
  planning,
  ...run
}: TelegramHistoryImportRun & {
  planning: TelegramHistoryImportPlanning;
}): Promise<void> => kv.set(getPlanningKey(run), planning);

export const getTelegramHistoryImportChatProgress = (
  chat: TelegramHistoryImportChat,
): Promise<TelegramHistoryImportChatProgress | null> =>
  kv.get<TelegramHistoryImportChatProgress>(getChatProgressKey(chat));

export const saveTelegramHistoryImportChatProgress = ({
  progress,
  ...chat
}: TelegramHistoryImportChat & {
  progress: TelegramHistoryImportChatProgress;
}): Promise<void> => kv.set(getChatProgressKey(chat), progress);

// Runs started before 0.3 stored their progress and listed chats in chunk keys
const getLegacyKeys = (
  run: TelegramHistoryImportRun,
  { chunkCount, plannedChunkCount }: TelegramLegacyHistoryImportPlanning,
): string[] => [
  `telegram-history-import-progress:${run.connectedAccountId}:${run.runId}`,
  ...Array.from(
    { length: chunkCount ?? plannedChunkCount ?? 0 },
    (_, chunkIndex) =>
      `telegram-history-import-chats:${run.connectedAccountId}:${run.runId}:${chunkIndex}`,
  ),
];

export const deleteTelegramHistoryImportData = async (
  run: TelegramHistoryImportRun,
): Promise<void> => {
  const planning =
    (await kv.get<
      TelegramHistoryImportPlanning & TelegramLegacyHistoryImportPlanning
    >(getPlanningKey(run))) ?? {};
  const { chatIds = [] } = planning;

  await Promise.all([
    ...chatIds.map((chatId) =>
      kv.delete(getChatProgressKey({ ...run, chatId })),
    ),
    ...getLegacyKeys(run, planning).map((key) => kv.delete(key)),
  ]);
  await kv.delete(getPlanningKey(run));
};
