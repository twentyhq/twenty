import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { useUpdateCurrentWorkspace } from '@/settings/workspace/hooks/useUpdateCurrentWorkspace';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { IconClick } from 'twenty-ui/icon';
import { useLingui } from '@lingui/react/macro';

export const ClickTrackingSwitch = () => {
  const { t } = useLingui();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateCurrentWorkspace, isSaving } = useUpdateCurrentWorkspace();

  return (
    <>
      {currentWorkspace ? (
        <SettingsOptionCardContentSwitch
          Icon={IconClick}
          title={t`Track link clicks`}
          description={t`Count clicks by routing campaign links through Twenty before the original page.`}
          checked={currentWorkspace.isCampaignClickTrackingEnabled}
          disabled={isSaving}
          onChange={(checked) =>
            updateCurrentWorkspace({ isCampaignClickTrackingEnabled: checked })
          }
        />
      ) : null}
    </>
  );
};
