import { kv } from 'twenty-sdk/logic-function';

import { type InstagramHistoryImportChatProgress } from 'src/logic-functions/types/instagram-history-import-chat-progress.type';
import { type InstagramHistoryImportPlanning } from 'src/logic-functions/types/instagram-history-import-planning.type';
import { type InstagramLegacyHistoryImportPlanning } from 'src/logic-functions/types/instagram-legacy-history-import-planning.type';

type InstagramHistoryImportRun = { connectedAccountId: string; runId: string };

type InstagramHistoryImportChat = InstagramHistoryImportRun & { chatId: string };

const getPlanningKey = ({
  connectedAccountId,
  runId,
}: InstagramHistoryImportRun): string =>
  `instagram-history-import-planning:${connectedAccountId}:${runId}`;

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

// Runs started before 0.3 stored their progress and listed chats in chunk keys
const getLegacyKeys = (
  run: InstagramHistoryImportRun,
  { chunkCount, plannedChunkCount }: InstagramLegacyHistoryImportPlanning,
): string[] => [
  `instagram-history-import-progress:${run.connectedAccountId}:${run.runId}`,
  ...Array.from(
    { length: chunkCount ?? plannedChunkCount ?? 0 },
    (_, chunkIndex) =>
      `instagram-history-import-chats:${run.connectedAccountId}:${run.runId}:${chunkIndex}`,
  ),
];

export const deleteInstagramHistoryImportData = async (
  run: InstagramHistoryImportRun,
): Promise<void> => {
  const planning =
    (await kv.get<
      InstagramHistoryImportPlanning & InstagramLegacyHistoryImportPlanning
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
