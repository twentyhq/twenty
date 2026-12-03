import { NavigationButton } from '@/ui/input/components/NavigationButton';

import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { useSettingsActiveTabId } from '@/settings/components/layout/useSettingsActiveTabId';
import { SettingsDiscoveryHeroCard } from '@/settings/components/SettingsDiscoveryHeroCard';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import PlaygroundCoverDark from '@/settings/developers/assets/cover-dark.png';
import PlaygroundCoverLight from '@/settings/developers/assets/cover-light.png';
import { PlaygroundSetupForm } from '@/settings/developers/components/PlaygroundSetupForm';
import { SettingsApiKeysTable } from '@/settings/developers/components/SettingsApiKeysTable';
import { SettingsWebhooksTable } from '@/settings/developers/components/SettingsWebhooksTable';
import { SETTINGS_DEVELOPERS_PAGE } from '@/settings/developers/constants/SettingsDevelopersPage';
import { SETTINGS_DEVELOPERS_SECTION_IDS } from '@/settings/developers/constants/SettingsDevelopersSectionIds';
import { SETTINGS_DEVELOPERS_TABS } from '@/settings/developers/constants/SettingsDevelopersTabs';
import { TableFooter } from '@/ui/layout/table/components/TableFooter';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconPlus, IconSparkle2 } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { useIsMobile } from 'twenty-ui/utilities';
import AppsCoverDark from '~/pages/settings/applications/assets/cover-dark.png';
import AppsCoverLight from '~/pages/settings/applications/assets/cover-light.png';
import { SettingsDevelopersClaimErrorTabEffect } from '~/pages/settings/developers/components/SettingsDevelopersClaimErrorTabEffect';
import { SettingsDevelopersLogsSection } from '~/pages/settings/developers/components/SettingsDevelopersLogsSection';
import { SettingsDevelopersAppsTab } from '~/pages/settings/developers/tabs/SettingsDevelopersAppsTab';
import { SettingsDevelopersCliTab } from '~/pages/settings/developers/tabs/SettingsDevelopersCliTab';

type TabKey =
  (typeof SETTINGS_DEVELOPERS_TABS.TABS_IDS)[keyof typeof SETTINGS_DEVELOPERS_TABS.TABS_IDS];

const SETTINGS_DEVELOPERS_HERO_INSTANCE_ID_PREFIX = 'settings-developers-hero';

const API_SECTIONS =
  SETTINGS_DEVELOPERS_PAGE.tabs[SETTINGS_DEVELOPERS_TABS.TABS_IDS.API].sections;

const WEBHOOKS_SECTIONS =
  SETTINGS_DEVELOPERS_PAGE.tabs[SETTINGS_DEVELOPERS_TABS.TABS_IDS.WEBHOOKS]
    .sections;

const StyledTabContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[10]};
  padding-top: ${themeCssVariables.spacing[6]};
`;

const StyledTableContainer = styled.div<{ isMobile?: boolean }>`
  display: flex;
  flex-direction: column;
  overflow: ${({ isMobile }) => (isMobile ? 'hidden' : 'visible')};
`;

export const SettingsDevelopers = () => {
  const isMobile = useIsMobile();
  const { t } = useLingui();

  const pageLabel = t(SETTINGS_DEVELOPERS_PAGE.label);

  const tabs = Object.entries(SETTINGS_DEVELOPERS_PAGE.tabs).map(
    ([id, tab]) => ({ id, title: t(tab.label), Icon: tab.Icon }),
  );

  const activeTab: TabKey =
    (useSettingsActiveTabId(
      SETTINGS_DEVELOPERS_TABS.COMPONENT_INSTANCE_ID,
      tabs.map((tab) => tab.id),
    ) as TabKey) ?? SETTINGS_DEVELOPERS_TABS.TABS_IDS.API;

  const isAppsTab = activeTab === SETTINGS_DEVELOPERS_TABS.TABS_IDS.APPS;
  const isCliTab = activeTab === SETTINGS_DEVELOPERS_TABS.TABS_IDS.CLI;

  return (
    <SettingsPageLayout
      title={pageLabel}
      secondaryBar={
        <SettingsTabBar
          aria-label={pageLabel}
          tabs={tabs}
          componentInstanceId={SETTINGS_DEVELOPERS_TABS.COMPONENT_INSTANCE_ID}
        />
      }
      links={[
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        { children: pageLabel },
      ]}
    >
      <SettingsDevelopersClaimErrorTabEffect
        tabListId={SETTINGS_DEVELOPERS_TABS.COMPONENT_INSTANCE_ID}
        appsTabId={SETTINGS_DEVELOPERS_TABS.TABS_IDS.APPS}
      />
      <SettingsPageContainer>
        <Section.Root>
          <SettingsDiscoveryHeroCard
            lightSrc={isAppsTab ? AppsCoverLight : PlaygroundCoverLight}
            darkSrc={isAppsTab ? AppsCoverDark : PlaygroundCoverDark}
            instanceIdPrefix={SETTINGS_DEVELOPERS_HERO_INSTANCE_ID_PREFIX}
            tabs={
              isAppsTab || isCliTab
                ? []
                : [
                    {
                      id: 'api_webhook_walkthrough',
                      title: t`Walkthrough`,
                      Icon: IconSparkle2,
                      vimeoId: '1217967646',
                      hasSound: true,
                    },
                  ]
            }
            playButtonAriaLabel={t`Watch API demo`}
          />
        </Section.Root>

        {activeTab === SETTINGS_DEVELOPERS_TABS.TABS_IDS.API && (
          <StyledTabContent>
            <SettingsSectionAnchor
              sectionId={SETTINGS_DEVELOPERS_SECTION_IDS.DOCUMENTATION}
            >
              <Section.Root>
                <Section.Header
                  title={t(
                    API_SECTIONS[SETTINGS_DEVELOPERS_SECTION_IDS.DOCUMENTATION]
                      .label,
                  )}
                  description={t`Try our REST or GraphQL API playgrounds`}
                />
                <PlaygroundSetupForm />
              </Section.Root>
            </SettingsSectionAnchor>

            <SettingsSectionAnchor
              sectionId={SETTINGS_DEVELOPERS_SECTION_IDS.API_KEYS}
            >
              <Section.Root>
                <Section.Header
                  title={t(
                    API_SECTIONS[SETTINGS_DEVELOPERS_SECTION_IDS.API_KEYS]
                      .label,
                  )}
                  description={t`Active API keys created by you or your team.`}
                />
                <StyledTableContainer isMobile={isMobile}>
                  <SettingsApiKeysTable />
                  <TableFooter>
                    <NavigationButton
                      startIcon={<IconPlus />}
                      size="sm"
                      to={getSettingsPath(SettingsPath.NewApiKey)}
                      variant="outline"
                    >{t`Create API key`}</NavigationButton>
                  </TableFooter>
                </StyledTableContainer>
              </Section.Root>
            </SettingsSectionAnchor>

            <SettingsDevelopersLogsSection />
          </StyledTabContent>
        )}

        {activeTab === SETTINGS_DEVELOPERS_TABS.TABS_IDS.WEBHOOKS && (
          <StyledTabContent>
            <SettingsSectionAnchor
              sectionId={SETTINGS_DEVELOPERS_SECTION_IDS.WEBHOOKS}
            >
              <Section.Root>
                <Section.Header
                  title={t(
                    WEBHOOKS_SECTIONS[SETTINGS_DEVELOPERS_SECTION_IDS.WEBHOOKS]
                      .label,
                  )}
                  description={t`Establish Webhook endpoints for notifications on asynchronous events.`}
                />
                <StyledTableContainer isMobile={isMobile}>
                  <SettingsWebhooksTable />
                  <TableFooter>
                    <NavigationButton
                      startIcon={<IconPlus />}
                      size="sm"
                      to={getSettingsPath(SettingsPath.NewWebhook)}
                      variant="outline"
                    >{t`Create webhook`}</NavigationButton>
                  </TableFooter>
                </StyledTableContainer>
              </Section.Root>
            </SettingsSectionAnchor>
          </StyledTabContent>
        )}

        {isAppsTab && <SettingsDevelopersAppsTab />}

        {isCliTab && <SettingsDevelopersCliTab />}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
