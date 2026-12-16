import { getMessengerSyncProgress } from 'src/front-components/utils/get-messenger-sync-progress.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

type MessengerSyncProgress = { runId: string; progress: number };

export const getNextMessengerSyncProgress = ({
  current,
  historyImport,
}: {
  current: MessengerSyncProgress | null;
  historyImport: MessengerHistoryImportState | null;
}): MessengerSyncProgress | null => {
  if (historyImport?.status !== 'IMPORTING') {
    return null;
  }

  const progress = getMessengerSyncProgress(historyImport);

  return {
    runId: historyImport.runId,
    progress:
      current?.runId === historyImport.runId
        ? Math.max(current.progress, progress)
        : progress,
  };
};
