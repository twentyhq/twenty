import { kv } from 'twenty-sdk/logic-function';

import { type MessengerHistoryImportChatProgress } from 'src/logic-functions/types/messenger-history-import-chat-progress.type';
import { type MessengerHistoryImportPlanning } from 'src/logic-functions/types/messenger-history-import-planning.type';

type MessengerHistoryImportRun = { connectedAccountId: string; runId: string };

type MessengerHistoryImportChat = MessengerHistoryImportRun & {
  chatId: string;
};

const getPlanningKey = ({
  connectedAccountId,
  runId,
}: MessengerHistoryImportRun): string =>
  `messenger-history-import-planning:${connectedAccountId}:${runId}`;

const getFinishedChatProgressesKey = ({
  connectedAccountId,
  runId,
}: MessengerHistoryImportRun): string =>
  `messenger-history-import-finished-chats:${connectedAccountId}:${runId}`;

const getChatProgressKey = ({
  connectedAccountId,
  runId,
  chatId,
}: MessengerHistoryImportChat): string =>
  `messenger-history-import-chat:${connectedAccountId}:${runId}:${chatId}`;

export const getMessengerHistoryImportPlanning = async (
  run: MessengerHistoryImportRun,
): Promise<MessengerHistoryImportPlanning> =>
  (await kv.get<MessengerHistoryImportPlanning>(getPlanningKey(run))) ?? {};

export const saveMessengerHistoryImportPlanning = ({
  planning,
  ...run
}: MessengerHistoryImportRun & {
  planning: MessengerHistoryImportPlanning;
}): Promise<void> => kv.set(getPlanningKey(run), planning);

export const getMessengerHistoryImportChatProgress = (
  chat: MessengerHistoryImportChat,
): Promise<MessengerHistoryImportChatProgress | null> =>
  kv.get<MessengerHistoryImportChatProgress>(getChatProgressKey(chat));

export const saveMessengerHistoryImportChatProgress = ({
  progress,
  ...chat
}: MessengerHistoryImportChat & {
  progress: MessengerHistoryImportChatProgress;
}): Promise<void> => kv.set(getChatProgressKey(chat), progress);

export const getMessengerHistoryImportFinishedChatProgresses = async (
  run: MessengerHistoryImportRun,
): Promise<Record<string, MessengerHistoryImportChatProgress>> =>
  (await kv.get<Record<string, MessengerHistoryImportChatProgress>>(
    getFinishedChatProgressesKey(run),
  )) ?? {};

export const saveMessengerHistoryImportFinishedChatProgresses = ({
  finishedChatProgresses,
  ...run
}: MessengerHistoryImportRun & {
  finishedChatProgresses: Record<string, MessengerHistoryImportChatProgress>;
}): Promise<void> =>
  kv.set(getFinishedChatProgressesKey(run), finishedChatProgresses);

export const deleteMessengerHistoryImportFinishedChatProgresses = async (
  run: MessengerHistoryImportRun,
): Promise<void> => {
  await kv.delete(getFinishedChatProgressesKey(run));
};

export const deleteMessengerHistoryImportData = async (
  run: MessengerHistoryImportRun,
): Promise<void> => {
  const { chatIds = [] } = await getMessengerHistoryImportPlanning(run);

  await Promise.all(
    chatIds.map((chatId) => kv.delete(getChatProgressKey({ ...run, chatId }))),
  );
  await kv.delete(getFinishedChatProgressesKey(run));
  await kv.delete(getPlanningKey(run));
};
