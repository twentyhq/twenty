import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';

import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsDiscoveryHeroCard } from '@/settings/components/SettingsDiscoveryHeroCard';
import { ClickTrackingSwitch } from '@/settings/workspace/components/ClickTrackingSwitch';
import { OpenTrackingSwitch } from '@/settings/workspace/components/OpenTrackingSwitch';
import { SettingsWorkspaceEmailGroupSection } from '@/settings/workspace/components/SettingsWorkspaceEmailGroupSection';
import { SettingsWorkspaceEmailSyncSection } from '@/settings/workspace/components/SettingsWorkspaceEmailSyncSection';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import {
  IconBrandWhatsapp,
  IconForbid,
  IconMailX,
  IconPhone,
} from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import coverDark from '~/pages/settings/communications/assets/cover-dark.png';
import coverLight from '~/pages/settings/communications/assets/cover-light.png';
import { SettingsCard } from '@/settings/components/SettingsCard';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SETTINGS_COMMUNICATION_PAGE } from '@/settings/workspace/constants/SettingsCommunicationPage';
import { SETTINGS_COMMUNICATION_SECTION_IDS } from '@/settings/workspace/constants/SettingsCommunicationSectionIds';
import { SETTINGS_COMMUNICATION_TABS } from '@/settings/workspace/constants/SettingsCommunicationTabs';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

const EMAILS_TAB =
  SETTINGS_COMMUNICATION_PAGE.tabs[SETTINGS_COMMUNICATION_TABS.TABS_IDS.EMAILS];

const StyledCardsColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

export const SettingsWorkspaceCommunications = () => {
  const theme = useTheme();

  const { t } = useLingui();

  const pageLabel = t(SETTINGS_COMMUNICATION_PAGE.label);

  const navigateSettings = useNavigateSettings();

  const tabs = [
    {
      id: SETTINGS_COMMUNICATION_TABS.TABS_IDS.EMAILS,
      title: t(EMAILS_TAB.label),
      Icon: EMAILS_TAB.Icon,
    },
    {
      id: SETTINGS_COMMUNICATION_TABS.TABS_IDS.WHATSAPP,
      title: t`Whatsapp`,
      Icon: IconBrandWhatsapp,
      disabled: true,
      pill: t`Soon`,
    },
    {
      id: SETTINGS_COMMUNICATION_TABS.TABS_IDS.CALLS,
      title: t`Calls`,
      Icon: IconPhone,
      disabled: true,
      pill: t`Soon`,
    },
  ];

  return (
    <SettingsPageLayout
      title={pageLabel}
      secondaryBar={
        <SettingsTabBar
          aria-label={t`Workspace communications`}
          tabs={tabs}
          componentInstanceId={
            SETTINGS_COMMUNICATION_TABS.COMPONENT_INSTANCE_ID
          }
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
      <SettingsPageContainer>
        <Section.Root>
          <SettingsDiscoveryHeroCard
            lightSrc={coverLight}
            darkSrc={coverDark}
            instanceIdPrefix="settings-communications-hero"
            tabs={[]}
          />
        </Section.Root>
        <SettingsSectionAnchor
          sectionId={SETTINGS_COMMUNICATION_SECTION_IDS.CHANNELS}
        >
          <SettingsWorkspaceEmailGroupSection />
        </SettingsSectionAnchor>
        <SettingsSectionAnchor
          sectionId={SETTINGS_COMMUNICATION_SECTION_IDS.SYNC}
        >
          <SettingsWorkspaceEmailSyncSection />
        </SettingsSectionAnchor>
        <SettingsSectionAnchor
          sectionId={SETTINGS_COMMUNICATION_SECTION_IDS.BLOCKLIST}
        >
          <Section.Root>
            <Section.Header
              title={t(
                EMAILS_TAB.sections[
                  SETTINGS_COMMUNICATION_SECTION_IDS.BLOCKLIST
                ].label,
              )}
              description={t`Exclude the following people and domains from the email and calendar sync of every workspace member`}
            />
            <StyledCardsColumn>
              <SettingsCard
                Icon={
                  <IconForbid
                    size={theme.icon.size.lg}
                    stroke={theme.icon.stroke.md}
                  />
                }
                title={t`Manage blocklist`}
                onClick={() =>
                  navigateSettings(SettingsPath.WorkspaceBlocklist)
                }
              />
            </StyledCardsColumn>
          </Section.Root>
        </SettingsSectionAnchor>
        <SettingsSectionAnchor
          sectionId={SETTINGS_COMMUNICATION_SECTION_IDS.TRACKING}
        >
          <Section.Root>
            <Section.Header
              title={t(
                EMAILS_TAB.sections[SETTINGS_COMMUNICATION_SECTION_IDS.TRACKING]
                  .label,
              )}
              description={t`Measure engagement on the campaigns this workspace sends`}
            />
            <Card.Root>
              <OpenTrackingSwitch divider />
              <ClickTrackingSwitch />
            </Card.Root>
          </Section.Root>
        </SettingsSectionAnchor>
        <SettingsSectionAnchor
          sectionId={SETTINGS_COMMUNICATION_SECTION_IDS.UNSUBSCRIBE}
        >
          <Section.Root>
            <Section.Header
              title={t(
                EMAILS_TAB.sections[
                  SETTINGS_COMMUNICATION_SECTION_IDS.UNSUBSCRIBE
                ].label,
              )}
              description={t`Manage unsubscribers, opt-out topics, and the page recipients see`}
            />
            <StyledCardsColumn>
              <SettingsCard
                Icon={
                  <IconMailX
                    size={theme.icon.size.lg}
                    stroke={theme.icon.stroke.md}
                  />
                }
                title={t`Manage unsubscribe`}
                onClick={() => navigateSettings(SettingsPath.Unsubscribe)}
              />
            </StyledCardsColumn>
          </Section.Root>
        </SettingsSectionAnchor>
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
