import { cancelInstagramHistoryImport } from 'src/logic-functions/utils/cancel-instagram-history-import.util';
import { startInstagramHistoryImport } from 'src/logic-functions/utils/start-instagram-history-import.util';
import { type InstagramSettings } from 'src/types/instagram-settings.type';
import { hasInstagramHistoryToImport } from 'src/utils/has-instagram-history-to-import.util';

export const restartInstagramHistoryImport = async ({
  connectedAccountId,
  settings,
  delayMs,
}: {
  connectedAccountId: string;
  settings: Pick<InstagramSettings, 'importPolicy' | 'selectedChats'>;
  delayMs?: number;
}): Promise<void> => {
  await cancelInstagramHistoryImport(connectedAccountId);

  if (!hasInstagramHistoryToImport(settings)) {
    return;
  }

  await startInstagramHistoryImport({ connectedAccountId, settings, delayMs });
};
