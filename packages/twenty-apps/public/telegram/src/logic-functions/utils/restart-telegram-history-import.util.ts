import { cancelTelegramHistoryImport } from 'src/logic-functions/utils/cancel-telegram-history-import.util';
import { startTelegramHistoryImport } from 'src/logic-functions/utils/start-telegram-history-import.util';
import { type TelegramSettings } from 'src/types/telegram-settings.type';
import { hasTelegramHistoryToImport } from 'src/utils/has-telegram-history-to-import.util';

export const restartTelegramHistoryImport = async ({
  connectedAccountId,
  settings,
  delayMs,
}: {
  connectedAccountId: string;
  settings: Pick<TelegramSettings, 'importPolicy' | 'selectedChats'>;
  delayMs?: number;
}): Promise<void> => {
  await cancelTelegramHistoryImport(connectedAccountId);

  if (!hasTelegramHistoryToImport(settings)) {
    return;
  }

  await startTelegramHistoryImport({ connectedAccountId, settings, delayMs });
};
