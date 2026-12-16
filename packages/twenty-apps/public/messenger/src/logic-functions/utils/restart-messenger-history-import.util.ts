import { cancelMessengerHistoryImport } from 'src/logic-functions/utils/cancel-messenger-history-import.util';
import { startMessengerHistoryImport } from 'src/logic-functions/utils/start-messenger-history-import.util';
import { type MessengerSettings } from 'src/types/messenger-settings.type';
import { hasMessengerHistoryToImport } from 'src/utils/has-messenger-history-to-import.util';

export const restartMessengerHistoryImport = async ({
  connectedAccountId,
  settings,
  delayMs,
}: {
  connectedAccountId: string;
  settings: Pick<MessengerSettings, 'importPolicy' | 'selectedChats'>;
  delayMs?: number;
}): Promise<void> => {
  await cancelMessengerHistoryImport(connectedAccountId);

  if (!hasMessengerHistoryToImport(settings)) {
    return;
  }

  await startMessengerHistoryImport({ connectedAccountId, settings, delayMs });
};
