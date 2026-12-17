import { type InstagramConnectionSummary } from 'src/types/instagram-connection-summary.type';
import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';
import { type InstagramSettings } from 'src/types/instagram-settings.type';
import { type InstagramVisibility } from 'src/types/instagram-visibility.type';

export type InstagramSettingsView =
  | { isConnected: false }
  | {
      isConnected: true;
      connection: InstagramConnectionSummary;
      connections: InstagramConnectionSummary[];
      settings: InstagramSettings & { visibility: InstagramVisibility };
      historyImport: InstagramHistoryImportState | null;
    };
