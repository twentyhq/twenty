import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { useUpdateCurrentWorkspace } from '@/settings/workspace/hooks/useUpdateCurrentWorkspace';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { IconEye } from 'twenty-ui/icon';
import { useLingui } from '@lingui/react/macro';

export const OpenTrackingSwitch = () => {
  const { t } = useLingui();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateCurrentWorkspace, isSaving } = useUpdateCurrentWorkspace();

  return (
    <>
      {currentWorkspace ? (
        <SettingsOptionCardContentSwitch
          Icon={IconEye}
          title={t`Track opens`}
          description={t`Count opens with an invisible image. Mail apps can block or preload it.`}
          divider
          checked={currentWorkspace.isCampaignOpenTrackingEnabled}
          disabled={isSaving}
          onChange={(checked) =>
            updateCurrentWorkspace({ isCampaignOpenTrackingEnabled: checked })
          }
        />
      ) : null}
    </>
  );
};
