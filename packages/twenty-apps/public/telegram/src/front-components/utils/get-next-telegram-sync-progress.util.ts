import { getTelegramSyncProgress } from 'src/front-components/utils/get-telegram-sync-progress.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

type TelegramSyncProgress = { runId: string; progress: number };

export const getNextTelegramSyncProgress = ({
  current,
  historyImport,
}: {
  current: TelegramSyncProgress | null;
  historyImport: TelegramHistoryImportState | null;
}): TelegramSyncProgress | null => {
  if (historyImport?.status !== 'IMPORTING') {
    return null;
  }

  const progress = getTelegramSyncProgress(historyImport);

  return {
    runId: historyImport.runId,
    progress:
      current?.runId === historyImport.runId
        ? Math.max(current.progress, progress)
        : progress,
  };
};
