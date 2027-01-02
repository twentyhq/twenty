import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { authProvidersState } from '@/client-config/states/authProvidersState';
import { isMultiWorkspaceEnabledState } from '@/client-config/states/isMultiWorkspaceEnabledState';
import { useReadDefaultDomainFromConfiguration } from '@/domain-manager/hooks/useReadDefaultDomainFromConfiguration';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { ssoIdentitiesProvidersState } from '@/settings/security/states/ssoIdentitiesProvidersState';
import { Select } from '@/ui/input/components/Select';
import { useUpdateCurrentWorkspace } from '@/settings/workspace/hooks/useUpdateCurrentWorkspace';
import { type CurrentWorkspaceUpdate } from '@/settings/workspace/types/CurrentWorkspaceUpdate';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useToast } from 'twenty-ui/components/feedback';
import {
  IconGoogle,
  IconLink,
  IconList,
  IconMicrosoft,
  IconPassword,
} from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';
import { WorkspaceDiscoverability } from '~/generated-metadata/graphql';

import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { TwoFactorAuthenticationSwitch } from './TwoFactorAuthenticationSwitch';

const StyledSettingsSecurityOptionsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

export const SettingsSecurityAuthProvidersOptionsList = () => {
  const { t } = useLingui();

  const { enqueueToast } = useToast();
  const ssoIdentitiesProviders = useAtomStateValue(ssoIdentitiesProvidersState);
  const authProviders = useAtomStateValue(authProvidersState);
  const isMultiWorkspaceEnabled = useAtomStateValue(
    isMultiWorkspaceEnabledState,
  );
  const { defaultDomain } = useReadDefaultDomainFromConfiguration();

  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateCurrentWorkspace } = useUpdateCurrentWorkspace();

  const enabledAuthMethodsCount = [
    currentWorkspace?.isGoogleAuthEnabled,
    currentWorkspace?.isMicrosoftAuthEnabled,
    currentWorkspace?.isPasswordAuthEnabled,
    ssoIdentitiesProviders.length > 0,
  ].filter((isAuthEnabled) => isAuthEnabled).length;

  const handleAuthMethodChange = (
    update: Pick<
      CurrentWorkspaceUpdate,
      'isGoogleAuthEnabled' | 'isMicrosoftAuthEnabled' | 'isPasswordAuthEnabled'
    >,
  ) => {
    const isDisabling = Object.values(update).includes(false);

    if (isDisabling && enabledAuthMethodsCount <= 1) {
      enqueueToast({
        status: 'error',
        children: t`At least one authentication method must be enabled`,
      });

      return;
    }

    void updateCurrentWorkspace(update);
  };

  const discoverabilityOptions = [
    {
      value: WorkspaceDiscoverability.PUBLIC,
      label: t`Discoverable`,
    },
    {
      value: WorkspaceDiscoverability.MEMBERS_AND_INVITEES,
      label: t`Members & invitees`,
    },
    {
      value: WorkspaceDiscoverability.HIDDEN,
      label: t`Hidden`,
    },
  ];

  const getDiscoverabilityDescription = (value: WorkspaceDiscoverability) => {
    switch (value) {
      case WorkspaceDiscoverability.MEMBERS_AND_INVITEES:
        return t`Hidden from email-domain discovery. Members and invitees still see it.`;
      case WorkspaceDiscoverability.HIDDEN:
        return t`Never shown at sign-in. Members use the workspace URL.`;
      case WorkspaceDiscoverability.PUBLIC:
      default:
        return t`Anyone with an approved email domain can find and join.`;
    }
  };

  return (
    <StyledSettingsSecurityOptionsList>
      {currentWorkspace && (
        <>
          <Card.Root>
            {authProviders.google === true && (
              <SettingsOptionCardContentSwitch
                Icon={IconGoogle}
                title={t`Google`}
                description={t`Allow logins through Google's single sign-on functionality.`}
                checked={currentWorkspace.isGoogleAuthEnabled}
                divider
                onChange={(isGoogleAuthEnabled) =>
                  handleAuthMethodChange({ isGoogleAuthEnabled })
                }
              />
            )}
            {authProviders.microsoft === true && (
              <SettingsOptionCardContentSwitch
                Icon={IconMicrosoft}
                title={t`Microsoft`}
                description={t`Allow logins through Microsoft's single sign-on functionality.`}
                checked={currentWorkspace.isMicrosoftAuthEnabled}
                divider
                onChange={(isMicrosoftAuthEnabled) =>
                  handleAuthMethodChange({ isMicrosoftAuthEnabled })
                }
              />
            )}
            {authProviders.password === true && (
              <SettingsOptionCardContentSwitch
                Icon={IconPassword}
                title={t`Password`}
                description={t`Allow users to sign in with an email and password.`}
                checked={currentWorkspace.isPasswordAuthEnabled}
                onChange={(isPasswordAuthEnabled) =>
                  handleAuthMethodChange({ isPasswordAuthEnabled })
                }
              />
            )}
          </Card.Root>
          <Card.Root>
            <SettingsOptionCardContentSwitch
              Icon={IconLink}
              title={t`Invite by Link`}
              description={t`Allow the invitation of new users by sharing an invite link.`}
              checked={currentWorkspace.isPublicInviteLinkEnabled}
              divider
              onChange={(isPublicInviteLinkEnabled) =>
                updateCurrentWorkspace({ isPublicInviteLinkEnabled })
              }
            />
            {isMultiWorkspaceEnabled && (
              <SettingsOptionCardContentSelect
                Icon={IconList}
                title={t`Discovery on ${defaultDomain}`}
                description={getDiscoverabilityDescription(
                  currentWorkspace.workspaceDiscoverability,
                )}
                divider
              >
                <Select<WorkspaceDiscoverability>
                  dropdownId="workspace-discoverability-select"
                  dropdownWidth={220}
                  value={currentWorkspace.workspaceDiscoverability}
                  onChange={(workspaceDiscoverability) =>
                    updateCurrentWorkspace({ workspaceDiscoverability })
                  }
                  options={discoverabilityOptions}
                  selectSizeVariant="small"
                  withSearchInput={false}
                />
              </SettingsOptionCardContentSelect>
            )}
            <TwoFactorAuthenticationSwitch />
          </Card.Root>
        </>
      )}
    </StyledSettingsSecurityOptionsList>
  );
};
