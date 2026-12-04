import { useLingui } from '@lingui/react/macro';

import { isMultiWorkspaceEnabledState } from '@/client-config/states/isMultiWorkspaceEnabledState';
import { useIsLogConsoleAllowed } from '@/log-console/hooks/useIsLogConsoleAllowed';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPreviewCard } from '@/settings/components/SettingsPreviewCard';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { useSettingsActiveTabId } from '@/settings/components/layout/useSettingsActiveTabId';
import { SettingsWorkspaceDomainCard } from '@/settings/domains/components/SettingsWorkspaceDomainCard';
import { SettingsLogs } from '@/settings/event-logs/components/SettingsLogs';
import { useSettingsRequiredAccess } from '@/settings/hooks/useSettingsRequiredAccess';
import { DeleteWorkspace } from '@/settings/profile/components/DeleteWorkspace';
import { SettingsPrivacy } from '@/settings/privacy/components/SettingsPrivacy';
import { useHasPrivacySettings } from '@/settings/privacy/hooks/useHasPrivacySettings';
import { SettingsSecuritySettings } from '@/settings/security/components/SettingsSecuritySettings';
import { getAccessibleSettingsPageDefinition } from '@/settings/utils/getAccessibleSettingsPageDefinition';
import { NameField } from '@/settings/workspace/components/NameField';
import { SETTINGS_GENERAL_PAGE } from '@/settings/workspace/constants/SettingsGeneralPage';
import { SETTINGS_GENERAL_SECTION_IDS } from '@/settings/workspace/constants/SettingsGeneralSectionIds';
import { SETTINGS_GENERAL_TABS } from '@/settings/workspace/constants/SettingsGeneralTabs';
import { WorkspaceAccentColorPreview } from '@/settings/workspace/components/WorkspaceAccentColorPreview';
import { WorkspaceInterfaceSection } from '@/settings/workspace/components/WorkspaceInterfaceSection';
import { WorkspaceLogoUploader } from '@/settings/workspace/components/WorkspaceLogoUploader';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { Section } from 'twenty-ui/components/layout';
import { IconHistory, IconShield } from 'twenty-ui/icon';
import { isDefined } from 'twenty-shared/utils';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

const GENERAL_TAB =
  SETTINGS_GENERAL_PAGE.tabs[SETTINGS_GENERAL_TABS.TABS_IDS.GENERAL];

export const SettingsGeneral = () => {
  const { t } = useLingui();

  const pageLabel = t(SETTINGS_GENERAL_PAGE.label);

  const isMultiWorkspaceEnabled = useAtomStateValue(
    isMultiWorkspaceEnabledState,
  );

  const { hasRequiredAccess } = useSettingsRequiredAccess();
  const isLogConsoleAllowed = useIsLogConsoleAllowed();
  const hasPrivacySettings = useHasPrivacySettings();
  const isWorkspaceAppearanceEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_WORKSPACE_APPEARANCE_ENABLED,
  );

  const privacyTabs = hasPrivacySettings
    ? [
        {
          id: SETTINGS_GENERAL_TABS.TABS_IDS.PRIVACY,
          title: t`Privacy`,
          Icon: IconShield,
        },
      ]
    : [];

  const accessibleTabs =
    getAccessibleSettingsPageDefinition({
      pageDefinition: SETTINGS_GENERAL_PAGE,
      hasRequiredAccess,
    }).tabs ?? {};

  const isSecurityTabAccessible = isDefined(
    accessibleTabs[SETTINGS_GENERAL_TABS.TABS_IDS.SECURITY],
  );

  const tabs = [
    ...Object.entries(accessibleTabs).map(([id, tab]) => ({
      id,
      title: t(tab.label),
      Icon: tab.Icon,
    })),
    ...(isSecurityTabAccessible
      ? [
          ...privacyTabs,
          ...(isLogConsoleAllowed
            ? []
            : [
                {
                  id: SETTINGS_GENERAL_TABS.TABS_IDS.LOGS,
                  title: t`Logs`,
                  Icon: IconHistory,
                },
              ]),
        ]
      : []),
  ];

  const activeTabId = useSettingsActiveTabId(
    SETTINGS_GENERAL_TABS.COMPONENT_INSTANCE_ID,
    tabs.map((tab) => tab.id),
  );

  const renderActiveTabContent = () => {
    if (activeTabId === SETTINGS_GENERAL_TABS.TABS_IDS.SECURITY) {
      return <SettingsSecuritySettings />;
    }

    if (activeTabId === SETTINGS_GENERAL_TABS.TABS_IDS.PRIVACY) {
      return <SettingsPrivacy />;
    }

    return (
      <>
        {isWorkspaceAppearanceEnabled && (
          <Section.Root>
            <SettingsPreviewCard
              hasPreviewGutter={false}
              isPreviewTitleVisible={false}
              preview={<WorkspaceAccentColorPreview />}
            />
          </Section.Root>
        )}
        <SettingsSectionAnchor sectionId={SETTINGS_GENERAL_SECTION_IDS.PICTURE}>
          <Section.Root>
            <Section.Header
              title={t(
                GENERAL_TAB.sections[SETTINGS_GENERAL_SECTION_IDS.PICTURE]
                  .label,
              )}
            />
            <WorkspaceLogoUploader />
          </Section.Root>
        </SettingsSectionAnchor>
        <SettingsSectionAnchor sectionId={SETTINGS_GENERAL_SECTION_IDS.NAME}>
          <Section.Root>
            <Section.Header
              title={t(
                GENERAL_TAB.sections[SETTINGS_GENERAL_SECTION_IDS.NAME].label,
              )}
              description={t`Name of your workspace`}
            />
            <NameField />
          </Section.Root>
        </SettingsSectionAnchor>
        {isWorkspaceAppearanceEnabled && <WorkspaceInterfaceSection />}
        {isMultiWorkspaceEnabled && (
          <Section.Root>
            <Section.Header
              title={t`Workspace domain`}
              description={t`Edit your subdomain name or set a custom domain.`}
            />
            <SettingsWorkspaceDomainCard />
          </Section.Root>
        )}
        <SettingsSectionAnchor
          sectionId={SETTINGS_GENERAL_SECTION_IDS.DANGER_ZONE}
        >
          <Section.Root>
            <Section.Header
              title={t(
                GENERAL_TAB.sections[SETTINGS_GENERAL_SECTION_IDS.DANGER_ZONE]
                  .label,
              )}
              description={t`Delete your whole workspace`}
            />
            <DeleteWorkspace />
          </Section.Root>
        </SettingsSectionAnchor>
      </>
    );
  };

  return (
    <SettingsPageLayout
      title={pageLabel}
      secondaryBar={
        tabs.length > 1 ? (
          <SettingsTabBar
            aria-label={t`General settings`}
            tabs={tabs}
            componentInstanceId={SETTINGS_GENERAL_TABS.COMPONENT_INSTANCE_ID}
          />
        ) : undefined
      }
      links={[{ children: t`Workspace` }, { children: pageLabel }]}
    >
      {activeTabId === SETTINGS_GENERAL_TABS.TABS_IDS.LOGS ? (
        <SettingsLogs />
      ) : (
        <SettingsPageContainer>
          {renderActiveTabContent()}
        </SettingsPageContainer>
      )}
    </SettingsPageLayout>
  );
};
