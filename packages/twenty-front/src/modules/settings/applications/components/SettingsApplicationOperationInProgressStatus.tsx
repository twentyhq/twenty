import { formatQueueJobProgressLabel } from '@/queue-job/utils/formatQueueJobProgressLabel';
import { type SettingsApplicationLifecycleJob } from '@/settings/applications/types/SettingsApplicationLifecycleJob';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Status } from 'twenty-ui/primitives/data-display';
import { ApplicationLifecycleOperation } from '~/generated-metadata/graphql';

type SettingsApplicationOperationInProgressStatusProps = Pick<
  SettingsApplicationLifecycleJob,
  'operation' | 'progress'
>;

export const SettingsApplicationOperationInProgressStatus = ({
  operation,
  progress,
}: SettingsApplicationOperationInProgressStatusProps) => {
  const { t } = useLingui();

  const operationLabels: Record<ApplicationLifecycleOperation, string> = {
    [ApplicationLifecycleOperation.INSTALL]: t`Installing`,
    [ApplicationLifecycleOperation.UNINSTALL]: t`Uninstalling`,
    [ApplicationLifecycleOperation.UPGRADE]: t`Upgrading`,
  };

  return (
    <Status color="blue" weight="medium" loading>
      {operationLabels[operation]}
      {isDefined(progress) && ` ${formatQueueJobProgressLabel(progress)}`}
    </Status>
  );
};
