import { AppChip } from '@/applications/components/AppChip';
import { type BuiltInAccountApp } from '@/settings/app-preferences/types/BuiltInAccountApp';
import { getBuiltInAccountAppLogoUrl } from '@/settings/app-preferences/utils/getBuiltInAccountAppLogoUrl';
import { SettingsBuiltInAccountAppContentSection } from '@/settings/app-preferences/components/SettingsBuiltInAccountAppContentSection';
import {
  type SettingsApplicationConfigurationLink,
  SettingsApplicationConfigurationSection,
} from '@/settings/applications/components/SettingsApplicationConfigurationSection';
import { SettingsApplicationOverviewCard } from '@/settings/applications/components/SettingsApplicationOverviewCard';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { SETTINGS_COMMUNICATION_PAGE } from '@/settings/workspace/constants/SettingsCommunicationPage';
import { SETTINGS_COMMUNICATION_SECTION_IDS } from '@/settings/workspace/constants/SettingsCommunicationSectionIds';
import { SETTINGS_COMMUNICATION_TABS } from '@/settings/workspace/constants/SettingsCommunicationTabs';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isNonEmptyArray } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconForbid, IconRefresh, IconUser } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

const EMAILS_TAB =
  SETTINGS_COMMUNICATION_PAGE.tabs[SETTINGS_COMMUNICATION_TABS.TABS_IDS.EMAILS];

type SettingsBuiltInAccountAppDetailsProps = {
  builtInAccountApp: BuiltInAccountApp;
};

export const SettingsBuiltInAccountAppDetails = ({
  builtInAccountApp,
}: SettingsBuiltInAccountAppDetailsProps) => {
  const { t } = useLingui();

  const appName = t(builtInAccountApp.name);
  const logoUrl = getBuiltInAccountAppLogoUrl(builtInAccountApp);
  const navigateSettings = useNavigateSettings();

  const canAccessApplicationPreferences = useHasPermissionFlag(
    PermissionFlagType.CONNECTED_ACCOUNTS,
  );
  const canManageWorkspace = useHasPermissionFlag(PermissionFlagType.WORKSPACE);

  const configurationLinks: SettingsApplicationConfigurationLink[] =
    canManageWorkspace
      ? [
          {
            id: SETTINGS_COMMUNICATION_SECTION_IDS.SYNC,
            title: t(
              EMAILS_TAB.sections[SETTINGS_COMMUNICATION_SECTION_IDS.SYNC]
                .label,
            ),
            Icon: IconRefresh,
            to: getSettingsPath(
              SettingsPath.WorkspaceCommunications,
              undefined,
              undefined,
              `${SETTINGS_COMMUNICATION_TABS.TABS_IDS.EMAILS}/${SETTINGS_COMMUNICATION_SECTION_IDS.SYNC}`,
            ),
          },
          {
            id: SETTINGS_COMMUNICATION_SECTION_IDS.BLOCKLIST,
            title: t(
              EMAILS_TAB.sections[SETTINGS_COMMUNICATION_SECTION_IDS.BLOCKLIST]
                .label,
            ),
            Icon: IconForbid,
            to: getSettingsPath(SettingsPath.WorkspaceBlocklist),
          },
        ]
      : [];

  return (
    <SettingsPageLayout
      title={appName}
      icon={
        <AppChip
          logoUrl={logoUrl}
          fallbackApplicationData={{ name: appName }}
          size="md"
          chipOnly
        />
      }
      links={[
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        {
          children: t`Apps`,
          href: getSettingsPath(SettingsPath.Applications),
        },
        { children: appName },
      ]}
    >
      <SettingsPageContainer overflow="visible">
        <Section.Root>
          <SettingsApplicationOverviewCard
            logoUrl={logoUrl}
            displayName={appName}
            description={t(builtInAccountApp.description)}
            coverImageUrl={builtInAccountApp.coverImage}
            actions={
              canAccessApplicationPreferences
                ? [
                    <Button
                      key="preferences"
                      startIcon={<IconUser />}
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        navigateSettings(SettingsPath.AppPreferencesApp, {
                          applicationId: builtInAccountApp.id,
                        })
                      }
                    >
                      {t`Open app preferences`}
                    </Button>,
                  ]
                : undefined
            }
          />
        </Section.Root>
        {isNonEmptyArray(configurationLinks) && (
          <SettingsApplicationConfigurationSection
            applicationName={appName}
            links={configurationLinks}
          />
        )}
        <SettingsBuiltInAccountAppContentSection
          builtInAccountApp={builtInAccountApp}
          applicationName={appName}
        />
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
