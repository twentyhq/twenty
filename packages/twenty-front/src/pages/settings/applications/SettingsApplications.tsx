import { SettingsDiscoveryHeroCard } from '@/settings/components/SettingsDiscoveryHeroCard';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SETTINGS_DEVELOPERS_TABS } from '@/settings/developers/constants/SettingsDevelopersTabs';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { useSettingsActiveTabId } from '@/settings/components/layout/useSettingsActiveTabId';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyArray } from '@sniptt/guards';
import { Navigate, useLocation } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconSparkle2 } from 'twenty-ui/icon';
import coverDark from '~/pages/settings/applications/assets/cover-dark.png';
import coverLight from '~/pages/settings/applications/assets/cover-light.png';
import { SettingsApplicationsAvailableTab } from '~/pages/settings/applications/tabs/SettingsApplicationsAvailableTab';
import { SettingsApplicationInstallPolicySection } from '@/settings/applications/components/SettingsApplicationInstallPolicySection';
import { SettingsApplicationInstallRequestsSection } from '@/settings/applications/components/SettingsApplicationInstallRequestsSection';
import { SettingsApplicationsInstalledAppsSection } from '@/settings/applications/components/SettingsApplicationsInstalledAppsSection';
import { usePendingApplicationInstallRequests } from '@/settings/applications/hooks/usePendingApplicationInstallRequests';
import { SETTINGS_APPLICATIONS_PAGE } from '@/settings/applications/constants/SettingsApplicationsPage';
import { SETTINGS_APPLICATIONS_TABS } from '@/settings/applications/constants/SettingsApplicationsTabs';

const APPLICATIONS_HERO_INSTANCE_ID_PREFIX = 'settings-applications-hero';
// Docs and older links still point to the developer tab that moved to the Developers page
const LEGACY_DEVELOPER_TAB_HASH = '#developer';

const MARKETPLACE_TAB =
  SETTINGS_APPLICATIONS_PAGE.tabs[
    SETTINGS_APPLICATIONS_TABS.TABS_IDS.MARKETPLACE
  ];
const INSTALLED_TAB =
  SETTINGS_APPLICATIONS_PAGE.tabs[
    SETTINGS_APPLICATIONS_TABS.TABS_IDS.INSTALLED
  ];

export const SettingsApplications = () => {
  const { t } = useLingui();
  const location = useLocation();
  const { installRequests } = usePendingApplicationInstallRequests();

  const tabs = [
    {
      id: SETTINGS_APPLICATIONS_TABS.TABS_IDS.MARKETPLACE,
      title: t(MARKETPLACE_TAB.label),
      Icon: MARKETPLACE_TAB.Icon,
      pill: t`Beta`,
    },
    {
      id: SETTINGS_APPLICATIONS_TABS.TABS_IDS.INSTALLED,
      title: t(INSTALLED_TAB.label),
      Icon: INSTALLED_TAB.Icon,
      pill: isNonEmptyArray(installRequests)
        ? plural(installRequests.length, {
            one: '# request',
            other: '# requests',
          })
        : undefined,
    },
  ];

  const activeTabId = useSettingsActiveTabId(
    SETTINGS_APPLICATIONS_TABS.COMPONENT_INSTANCE_ID,
    tabs.map((tab) => tab.id),
  );

  const renderActiveTabContent = () => {
    switch (activeTabId) {
      case SETTINGS_APPLICATIONS_TABS.TABS_IDS.MARKETPLACE:
        return <SettingsApplicationsAvailableTab />;
      case SETTINGS_APPLICATIONS_TABS.TABS_IDS.INSTALLED:
        return (
          <>
            <SettingsApplicationInstallRequestsSection />
            <SettingsApplicationInstallPolicySection />
            <SettingsApplicationsInstalledAppsSection />
          </>
        );
      default:
        return <SettingsApplicationsAvailableTab />;
    }
  };

  if (location.hash === LEGACY_DEVELOPER_TAB_HASH) {
    return (
      <Navigate
        to={`${getSettingsPath(SettingsPath.Developers)}${location.search}#${SETTINGS_DEVELOPERS_TABS.TABS_IDS.APPS}`}
        replace
      />
    );
  }

  return (
    <SettingsPageLayout
      title={t`Applications`}
      secondaryBar={
        <SettingsTabBar
          aria-label={t`Applications`}
          tabs={tabs}
          componentInstanceId={SETTINGS_APPLICATIONS_TABS.COMPONENT_INSTANCE_ID}
        />
      }
      links={[
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        { children: t`Applications` },
      ]}
    >
      <SettingsPageContainer>
        <Section.Root>
          <SettingsDiscoveryHeroCard
            lightSrc={coverLight}
            darkSrc={coverDark}
            instanceIdPrefix={APPLICATIONS_HERO_INSTANCE_ID_PREFIX}
            tabs={[
              {
                id: 'app_marketplace_walkthrough',
                title: t`Walkthrough`,
                Icon: IconSparkle2,
                vimeoId: '1217964666',
                hasSound: true,
              },
            ]}
            playButtonAriaLabel={t`Watch apps demo`}
          />
        </Section.Root>
        {renderActiveTabContent()}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
