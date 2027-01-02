import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { authProvidersState } from '@/client-config/states/authProvidersState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { useUpdateCurrentWorkspace } from '@/settings/workspace/hooks/useUpdateCurrentWorkspace';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { IconGoogle, IconMicrosoft, IconPassword } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledSettingsSecurityOptionsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

export const SettingsSecurityAuthBypassOptionsList = () => {
  const { t } = useLingui();
  const authProviders = useAtomStateValue(authProvidersState);
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateCurrentWorkspace } = useUpdateCurrentWorkspace();

  if (!currentWorkspace) {
    return null;
  }

  return (
    <StyledSettingsSecurityOptionsList>
      <Card.Root>
        {authProviders.google && (
          <SettingsOptionCardContentSwitch
            Icon={IconGoogle}
            title={t`Google`}
            description={t`Allow Google-based login for users with SSO bypass permissions.`}
            checked={currentWorkspace.isGoogleAuthBypassEnabled}
            divider
            onChange={(isGoogleAuthBypassEnabled) =>
              updateCurrentWorkspace({ isGoogleAuthBypassEnabled })
            }
          />
        )}
        {authProviders.microsoft && (
          <SettingsOptionCardContentSwitch
            Icon={IconMicrosoft}
            title={t`Microsoft`}
            description={t`Allow Microsoft-based login for users with SSO bypass permissions.`}
            checked={currentWorkspace.isMicrosoftAuthBypassEnabled}
            divider
            onChange={(isMicrosoftAuthBypassEnabled) =>
              updateCurrentWorkspace({ isMicrosoftAuthBypassEnabled })
            }
          />
        )}
        {authProviders.password && (
          <SettingsOptionCardContentSwitch
            Icon={IconPassword}
            title={t`Password`}
            description={t`Allow email & password login for SSO bypass users.`}
            checked={currentWorkspace.isPasswordAuthBypassEnabled}
            onChange={(isPasswordAuthBypassEnabled) =>
              updateCurrentWorkspace({ isPasswordAuthBypassEnabled })
            }
          />
        )}
      </Card.Root>
    </StyledSettingsSecurityOptionsList>
  );
};
