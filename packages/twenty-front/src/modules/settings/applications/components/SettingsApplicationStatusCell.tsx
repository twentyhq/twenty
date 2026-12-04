import { SettingsConnectedAccountSyncStatus } from '@/settings/app-preferences/components/SettingsConnectedAccountSyncStatus';
import { SettingsApplicationOperationInProgressStatus } from '@/settings/applications/components/SettingsApplicationOperationInProgressStatus';
import { SettingsSyncFailedStatus } from '@/settings/applications/components/SettingsSyncFailedStatus';
import { type SettingsApplicationStatus } from '@/settings/applications/types/SettingsApplicationStatus';
import { getHighestPrioritySettingsApplicationStatus } from '@/settings/applications/utils/getHighestPrioritySettingsApplicationStatus';
import { useLingui } from '@lingui/react/macro';
import { Status } from 'twenty-ui/primitives/data-display';

type SettingsApplicationStatusCellProps = {
  statuses?: SettingsApplicationStatus[];
};

export const SettingsApplicationStatusCell = ({
  statuses = [],
}: SettingsApplicationStatusCellProps) => {
  const { t } = useLingui();
  const status = getHighestPrioritySettingsApplicationStatus(statuses);

  switch (status?.type) {
    case 'operationInProgress':
      return (
        <SettingsApplicationOperationInProgressStatus
          operation={status.operation}
          progress={status.progress}
        />
      );
    case 'accountSyncIssue':
      return <SettingsConnectedAccountSyncStatus account={status.account} />;
    case 'reconnectNeeded':
      return <SettingsSyncFailedStatus />;
    case 'missingConfiguration':
      return (
        <Status color="orange" weight="medium">{t`Setup incomplete`}</Status>
      );
    case 'notConnected':
      return <Status color="gray" weight="medium">{t`Not connected`}</Status>;
    case 'updateAvailable':
      return <Status color="blue" weight="medium">{t`Update`}</Status>;
    default:
      return null;
  }
};
