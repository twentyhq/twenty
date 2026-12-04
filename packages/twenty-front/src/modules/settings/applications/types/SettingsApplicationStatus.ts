import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { type SettingsApplicationLifecycleJob } from '@/settings/applications/types/SettingsApplicationLifecycleJob';

export type SettingsApplicationStatus<TConnectedAccount = ConnectedAccount> =
  | { type: 'accountSyncIssue'; account: TConnectedAccount }
  | { type: 'reconnectNeeded' }
  | { type: 'missingConfiguration' }
  | { type: 'notConnected' }
  | { type: 'updateAvailable' }
  | ({ type: 'operationInProgress' } & Pick<
      SettingsApplicationLifecycleJob,
      'operation' | 'progress'
    >);
