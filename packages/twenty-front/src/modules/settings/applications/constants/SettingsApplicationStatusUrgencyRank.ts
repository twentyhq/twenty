import { type SettingsApplicationStatus } from '@/settings/applications/types/SettingsApplicationStatus';

export const SETTINGS_APPLICATION_STATUS_URGENCY_RANK: Record<
  SettingsApplicationStatus['type'],
  number
> = {
  operationInProgress: 0,
  reconnectNeeded: 1,
  accountSyncIssue: 2,
  missingConfiguration: 3,
  notConnected: 4,
  updateAvailable: 5,
};
