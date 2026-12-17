import { kv } from 'twenty-sdk/logic-function';

import { type InstagramHistoryImportChatProgress } from 'src/logic-functions/types/instagram-history-import-chat-progress.type';
import { type InstagramHistoryImportPlanning } from 'src/logic-functions/types/instagram-history-import-planning.type';

type InstagramHistoryImportRun = { connectedAccountId: string; runId: string };

type InstagramHistoryImportChat = InstagramHistoryImportRun & {
  chatId: string;
};

const getPlanningKey = ({
  connectedAccountId,
  runId,
}: InstagramHistoryImportRun): string =>
  `instagram-history-import-planning:${connectedAccountId}:${runId}`;

const getFinishedChatProgressesKey = ({
  connectedAccountId,
  runId,
}: InstagramHistoryImportRun): string =>
  `instagram-history-import-finished-chats:${connectedAccountId}:${runId}`;

const getChatProgressKey = ({
  connectedAccountId,
  runId,
  chatId,
}: InstagramHistoryImportChat): string =>
  `instagram-history-import-chat:${connectedAccountId}:${runId}:${chatId}`;

export const getInstagramHistoryImportPlanning = async (
  run: InstagramHistoryImportRun,
): Promise<InstagramHistoryImportPlanning> =>
  (await kv.get<InstagramHistoryImportPlanning>(getPlanningKey(run))) ?? {};

export const saveInstagramHistoryImportPlanning = ({
  planning,
  ...run
}: InstagramHistoryImportRun & {
  planning: InstagramHistoryImportPlanning;
}): Promise<void> => kv.set(getPlanningKey(run), planning);

export const getInstagramHistoryImportChatProgress = (
  chat: InstagramHistoryImportChat,
): Promise<InstagramHistoryImportChatProgress | null> =>
  kv.get<InstagramHistoryImportChatProgress>(getChatProgressKey(chat));

export const saveInstagramHistoryImportChatProgress = ({
  progress,
  ...chat
}: InstagramHistoryImportChat & {
  progress: InstagramHistoryImportChatProgress;
}): Promise<void> => kv.set(getChatProgressKey(chat), progress);

export const getInstagramHistoryImportFinishedChatProgresses = async (
  run: InstagramHistoryImportRun,
): Promise<Record<string, InstagramHistoryImportChatProgress>> =>
  (await kv.get<Record<string, InstagramHistoryImportChatProgress>>(
    getFinishedChatProgressesKey(run),
  )) ?? {};

export const saveInstagramHistoryImportFinishedChatProgresses = ({
  finishedChatProgresses,
  ...run
}: InstagramHistoryImportRun & {
  finishedChatProgresses: Record<string, InstagramHistoryImportChatProgress>;
}): Promise<void> =>
  kv.set(getFinishedChatProgressesKey(run), finishedChatProgresses);

export const deleteInstagramHistoryImportFinishedChatProgresses = async (
  run: InstagramHistoryImportRun,
): Promise<void> => {
  await kv.delete(getFinishedChatProgressesKey(run));
};

export const deleteInstagramHistoryImportData = async (
  run: InstagramHistoryImportRun,
): Promise<void> => {
  const { chatIds = [] } = await getInstagramHistoryImportPlanning(run);

  await Promise.all(
    chatIds.map((chatId) => kv.delete(getChatProgressKey({ ...run, chatId }))),
  );
  await kv.delete(getFinishedChatProgressesKey(run));
  await kv.delete(getPlanningKey(run));
};
