import { ToastOnQueryErrorEffect } from '@/apollo/components/ToastOnQueryErrorEffect';
import { SettingsApplicationInstallRequestActionsCell } from '@/settings/applications/components/SettingsApplicationInstallRequestActionsCell';
import { SettingsApplicationInstallRequestAppCell } from '@/settings/applications/components/SettingsApplicationInstallRequestAppCell';
import { SettingsApplicationInstallRequestMemberCell } from '@/settings/applications/components/SettingsApplicationInstallRequestMemberCell';
import { SettingsApplicationInstallRequestRedirectCell } from '@/settings/applications/components/SettingsApplicationInstallRequestRedirectCell';
import { usePendingApplicationInstallRequests } from '@/settings/applications/hooks/usePendingApplicationInstallRequests';
import { SettingsTableListSection } from '@/settings/components/SettingsTableListSection';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyArray } from '@sniptt/guards';

export const SettingsApplicationInstallRequestsSection = () => {
  const { t } = useLingui();
  const { installRequests, error } = usePendingApplicationInstallRequests();

  return (
    <>
      <ToastOnQueryErrorEffect error={error} />
      {isNonEmptyArray(installRequests) && (
        <SettingsTableListSection
          title={t`Requests`}
          description={t`Apps members asked to connect. Accepting one installs it for the workspace.`}
          items={installRequests}
          gridAutoColumns="3fr 2fr 2fr 144px"
          columns={[
            {
              label: t`App`,
              overflow: 'hidden',
              Cell: SettingsApplicationInstallRequestAppCell,
            },
            {
              label: t`Redirects to`,
              overflow: 'hidden',
              Cell: SettingsApplicationInstallRequestRedirectCell,
            },
            {
              label: t`Requested by`,
              overflow: 'hidden',
              Cell: SettingsApplicationInstallRequestMemberCell,
            },
            {
              label: '',
              align: 'right',
              Cell: SettingsApplicationInstallRequestActionsCell,
            },
          ]}
        />
      )}
    </>
  );
};
