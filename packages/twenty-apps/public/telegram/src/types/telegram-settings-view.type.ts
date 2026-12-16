import { type TelegramConnectionSummary } from 'src/types/telegram-connection-summary.type';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';
import { type TelegramSettings } from 'src/types/telegram-settings.type';
import { type TelegramVisibility } from 'src/types/telegram-visibility.type';

export type TelegramSettingsView =
  | { isConnected: false }
  | {
      isConnected: true;
      connection: TelegramConnectionSummary;
      connections: TelegramConnectionSummary[];
      settings: TelegramSettings & { visibility: TelegramVisibility };
      historyImport: TelegramHistoryImportState | null;
    };
