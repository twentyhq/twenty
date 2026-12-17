import { kv } from 'twenty-sdk/logic-function';

import { type TelegramHistoryImportChatProgress } from 'src/logic-functions/types/telegram-history-import-chat-progress.type';
import { type TelegramHistoryImportPlanning } from 'src/logic-functions/types/telegram-history-import-planning.type';

type TelegramHistoryImportRun = { connectedAccountId: string; runId: string };

type TelegramHistoryImportChat = TelegramHistoryImportRun & { chatId: string };

const getPlanningKey = ({
  connectedAccountId,
  runId,
}: TelegramHistoryImportRun): string =>
  `telegram-history-import-planning:${connectedAccountId}:${runId}`;

const getFinishedChatProgressesKey = ({
  connectedAccountId,
  runId,
}: TelegramHistoryImportRun): string =>
  `telegram-history-import-finished-chats:${connectedAccountId}:${runId}`;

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

export const getTelegramHistoryImportFinishedChatProgresses = async (
  run: TelegramHistoryImportRun,
): Promise<Record<string, TelegramHistoryImportChatProgress>> =>
  (await kv.get<Record<string, TelegramHistoryImportChatProgress>>(
    getFinishedChatProgressesKey(run),
  )) ?? {};

export const saveTelegramHistoryImportFinishedChatProgresses = ({
  finishedChatProgresses,
  ...run
}: TelegramHistoryImportRun & {
  finishedChatProgresses: Record<string, TelegramHistoryImportChatProgress>;
}): Promise<void> =>
  kv.set(getFinishedChatProgressesKey(run), finishedChatProgresses);

export const deleteTelegramHistoryImportFinishedChatProgresses = async (
  run: TelegramHistoryImportRun,
): Promise<void> => {
  await kv.delete(getFinishedChatProgressesKey(run));
};

export const deleteTelegramHistoryImportData = async (
  run: TelegramHistoryImportRun,
): Promise<void> => {
  const { chatIds = [] } = await getTelegramHistoryImportPlanning(run);

  await Promise.all(
    chatIds.map((chatId) => kv.delete(getChatProgressKey({ ...run, chatId }))),
  );
  await kv.delete(getFinishedChatProgressesKey(run));
  await kv.delete(getPlanningKey(run));
};
