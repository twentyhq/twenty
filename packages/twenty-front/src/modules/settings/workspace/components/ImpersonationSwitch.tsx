import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { useUpdateCurrentWorkspace } from '@/settings/workspace/hooks/useUpdateCurrentWorkspace';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

import { IconLifebuoy } from 'twenty-ui/icon';

import { useLingui } from '@lingui/react/macro';

type ImpersonationSwitchProps = {
  divider?: boolean;
};

export const ImpersonationSwitch = ({ divider }: ImpersonationSwitchProps) => {
  const { t } = useLingui();

  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateCurrentWorkspace } = useUpdateCurrentWorkspace();

  return (
    <SettingsOptionCardContentSwitch
      Icon={IconLifebuoy}
      title={t`Allow Support Team Access`}
      description={t`Grant access to your workspace so we can troubleshoot problems.`}
      checked={currentWorkspace?.allowImpersonation ?? false}
      onChange={(checked) =>
        updateCurrentWorkspace({ allowImpersonation: checked })
      }
      divider={divider}
    />
  );
};
