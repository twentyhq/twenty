import { type MessengerConnectionSummary } from 'src/types/messenger-connection-summary.type';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';
import { type MessengerSettings } from 'src/types/messenger-settings.type';
import { type MessengerVisibility } from 'src/types/messenger-visibility.type';

export type MessengerSettingsView =
  | { isConnected: false }
  | {
      isConnected: true;
      connection: MessengerConnectionSummary;
      connections: MessengerConnectionSummary[];
      settings: MessengerSettings & { visibility: MessengerVisibility };
      historyImport: MessengerHistoryImportState | null;
    };
