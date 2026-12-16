import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { SettingsCard } from '@/settings/components/SettingsCard';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { DeleteAccount } from '@/settings/profile/components/DeleteAccount';
import { EmailField } from '@/settings/profile/components/EmailField';
import { NameFields } from '@/settings/profile/components/NameFields';
import { SetOrChangePassword } from '@/settings/profile/components/SetOrChangePassword';
import { SettingsProfileConnectedAppsSection } from '@/settings/profile/connected-apps/components/SettingsProfileConnectedAppsSection';
import { SETTINGS_PROFILE_PAGE } from '@/settings/profile/constants/SettingsProfilePage';
import { SETTINGS_PROFILE_SECTION_IDS } from '@/settings/profile/constants/SettingsProfileSectionIds';
import { SETTINGS_PROFILE_TAB_ID } from '@/settings/profile/constants/SettingsProfileTabId';
import { SettingsProfileDevicesSection } from '@/settings/profile/devices/components/SettingsProfileDevicesSection';
import { useCanChangePassword } from '@/settings/profile/hooks/useCanChangePassword';
import { useCurrentUserWorkspaceTwoFactorAuthentication } from '@/settings/two-factor-authentication/hooks/useCurrentUserWorkspaceTwoFactorAuthentication';
import { WorkspaceMemberPictureUploader } from '@/settings/workspace-member/components/WorkspaceMemberPictureUploader';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { Trans, useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconShield } from 'twenty-ui/icon';
import { Status } from 'twenty-ui/primitives/data-display';

const PROFILE_SECTIONS =
  SETTINGS_PROFILE_PAGE.tabs[SETTINGS_PROFILE_TAB_ID].sections;

export const SettingsProfile = () => {
  const { t } = useLingui();
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  const { currentUserWorkspaceTwoFactorAuthenticationMethods } =
    useCurrentUserWorkspaceTwoFactorAuthentication();

  const has2FAMethod =
    currentUserWorkspaceTwoFactorAuthenticationMethods['TOTP']?.status ===
    'VERIFIED';

  const { canChangePassword } = useCanChangePassword();

  if (!currentWorkspaceMember?.id) {
    return null;
  }

  const pageLabel = t(SETTINGS_PROFILE_PAGE.label);

  return (
    <SettingsPageLayout
      title={pageLabel}
      links={[
        {
          children: <Trans>User</Trans>,
          href: getSettingsPath(SettingsPath.ProfilePage),
        },
        { children: pageLabel },
      ]}
    >
      <SettingsPageContainer>
        <SettingsSectionAnchor sectionId={SETTINGS_PROFILE_SECTION_IDS.PICTURE}>
          <Section.Root>
            <Section.Header
              title={t(
                PROFILE_SECTIONS[SETTINGS_PROFILE_SECTION_IDS.PICTURE].label,
              )}
            />
            <WorkspaceMemberPictureUploader
              workspaceMemberId={currentWorkspaceMember.id}
            />
          </Section.Root>
        </SettingsSectionAnchor>
        <SettingsSectionAnchor sectionId={SETTINGS_PROFILE_SECTION_IDS.NAME}>
          <Section.Root>
            <Section.Header
              title={t(
                PROFILE_SECTIONS[SETTINGS_PROFILE_SECTION_IDS.NAME].label,
              )}
              description={t`Your name as it will be displayed`}
            />
            <NameFields key={currentWorkspaceMember.id} />
          </Section.Root>
        </SettingsSectionAnchor>
        <SettingsSectionAnchor sectionId={SETTINGS_PROFILE_SECTION_IDS.EMAIL}>
          <Section.Root>
            <Section.Header
              title={t(
                PROFILE_SECTIONS[SETTINGS_PROFILE_SECTION_IDS.EMAIL].label,
              )}
              description={t`The email associated to your account`}
            />
            <EmailField />
          </Section.Root>
        </SettingsSectionAnchor>
        <SettingsSectionAnchor
          sectionId={SETTINGS_PROFILE_SECTION_IDS.TWO_FACTOR_AUTHENTICATION}
        >
          <Section.Root>
            <Section.Header
              title={t(
                PROFILE_SECTIONS[
                  SETTINGS_PROFILE_SECTION_IDS.TWO_FACTOR_AUTHENTICATION
                ].label,
              )}
              description={t`Enhances security by requiring a code along with your password`}
            />
            <SettingsCard
              to={getSettingsPath(
                SettingsPath.TwoFactorAuthenticationStrategyConfig,
                { twoFactorAuthenticationStrategy: 'TOTP' },
              )}
              title={t`Authenticator App`}
              Icon={<IconShield />}
              Status={
                has2FAMethod ? (
                  <Status color="turquoise">{t`Active`}</Status>
                ) : (
                  <Status color="gray">{t`Deactivated`}</Status>
                )
              }
            />
          </Section.Root>
        </SettingsSectionAnchor>
        {canChangePassword && (
          <Section.Root>
            <SetOrChangePassword />
          </Section.Root>
        )}
        <SettingsProfileDevicesSection />
        <SettingsProfileConnectedAppsSection />
        <SettingsSectionAnchor
          sectionId={SETTINGS_PROFILE_SECTION_IDS.DANGER_ZONE}
        >
          <Section.Root>
            <DeleteAccount />
          </Section.Root>
        </SettingsSectionAnchor>
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
