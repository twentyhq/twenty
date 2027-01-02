import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { useUpdateCurrentWorkspace } from '@/settings/workspace/hooks/useUpdateCurrentWorkspace';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

import { IconLifebuoy } from 'twenty-ui/icon';
import { useLingui } from '@lingui/react/macro';

export const TwoFactorAuthenticationSwitch = () => {
  const { t } = useLingui();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateCurrentWorkspace } = useUpdateCurrentWorkspace();

  return (
    <>
      {currentWorkspace && (
        <SettingsOptionCardContentSwitch
          Icon={IconLifebuoy}
          title={t`Two Factor Authentication`}
          description={t`Enforce two-step verification for every user login.`}
          checked={currentWorkspace.isTwoFactorAuthenticationEnforced}
          onChange={(checked) =>
            updateCurrentWorkspace({
              isTwoFactorAuthenticationEnforced: checked,
            })
          }
        />
      )}
    </>
  );
};
