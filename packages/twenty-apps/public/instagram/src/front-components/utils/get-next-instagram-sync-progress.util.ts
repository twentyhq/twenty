import { getInstagramSyncProgress } from 'src/front-components/utils/get-instagram-sync-progress.util';
import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';

type InstagramSyncProgress = { runId: string; progress: number };

export const getNextInstagramSyncProgress = ({
  current,
  historyImport,
}: {
  current: InstagramSyncProgress | null;
  historyImport: InstagramHistoryImportState | null;
}): InstagramSyncProgress | null => {
  if (historyImport?.status !== 'IMPORTING') {
    return null;
  }

  const progress = getInstagramSyncProgress(historyImport);

  return {
    runId: historyImport.runId,
    progress:
      current?.runId === historyImport.runId
        ? Math.max(current.progress, progress)
        : progress,
  };
};
