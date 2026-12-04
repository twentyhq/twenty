import { Trans, useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconLock, IconSparkle2 } from 'twenty-ui/icon';

import { SettingsDiscoveryHeroCard } from '@/settings/components/SettingsDiscoveryHeroCard';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { useSettingsActiveTabId } from '@/settings/components/layout/useSettingsActiveTabId';
import { SETTINGS_MEMBERS_PAGE } from '@/settings/members/constants/SettingsMembersPage';
import { SETTINGS_MEMBERS_TABS } from '@/settings/members/constants/SettingsMembersTabs';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import coverDark from '~/pages/settings/members/assets/cover-dark.png';
import coverLight from '~/pages/settings/members/assets/cover-light.png';
import { SettingsWorkspaceMembersInviteTab } from '~/pages/settings/members/tabs/SettingsWorkspaceMembersInviteTab';
import { SettingsWorkspaceMembersRolesTab } from '~/pages/settings/members/tabs/SettingsWorkspaceMembersRolesTab';
import { SettingsWorkspaceMembersTeamTab } from '~/pages/settings/members/tabs/SettingsWorkspaceMembersTeamTab';

const SETTINGS_MEMBERS_HERO_INSTANCE_ID_PREFIX = 'settings-members-hero';

const TEAM_TAB =
  SETTINGS_MEMBERS_PAGE.tabs[SETTINGS_MEMBERS_TABS.TABS_IDS.TEAM];
const INVITE_TAB =
  SETTINGS_MEMBERS_PAGE.tabs[SETTINGS_MEMBERS_TABS.TABS_IDS.INVITE];

export const SettingsWorkspaceMembers = () => {
  const { t } = useLingui();

  const pageLabel = t(SETTINGS_MEMBERS_PAGE.label);

  const hasRolesPermission = useHasPermissionFlag(PermissionFlagType.ROLES);

  const tabs = [
    {
      id: SETTINGS_MEMBERS_TABS.TABS_IDS.TEAM,
      title: t(TEAM_TAB.label),
      Icon: TEAM_TAB.Icon,
    },
    {
      id: SETTINGS_MEMBERS_TABS.TABS_IDS.INVITE,
      title: t(INVITE_TAB.label),
      Icon: INVITE_TAB.Icon,
    },
    ...(hasRolesPermission
      ? [
          {
            id: SETTINGS_MEMBERS_TABS.TABS_IDS.ROLES,
            title: t`Roles`,
            Icon: IconLock,
          },
        ]
      : []),
  ];

  const activeTabId = useSettingsActiveTabId(
    SETTINGS_MEMBERS_TABS.COMPONENT_INSTANCE_ID,
    tabs.map((tab) => tab.id),
  );

  const renderActiveTabContent = () => {
    switch (activeTabId) {
      case SETTINGS_MEMBERS_TABS.TABS_IDS.INVITE:
        return <SettingsWorkspaceMembersInviteTab />;
      case SETTINGS_MEMBERS_TABS.TABS_IDS.ROLES:
        return hasRolesPermission ? (
          <SettingsWorkspaceMembersRolesTab />
        ) : (
          <SettingsWorkspaceMembersTeamTab />
        );
      default:
        return <SettingsWorkspaceMembersTeamTab />;
    }
  };

  return (
    <SettingsPageLayout
      title={pageLabel}
      secondaryBar={
        <SettingsTabBar
          aria-label={t`Workspace members`}
          tabs={tabs}
          componentInstanceId={SETTINGS_MEMBERS_TABS.COMPONENT_INSTANCE_ID}
        />
      }
      links={[
        {
          children: <Trans>Workspace</Trans>,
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
            instanceIdPrefix={SETTINGS_MEMBERS_HERO_INSTANCE_ID_PREFIX}
            tabs={[
              {
                id: 'members_walkthrough',
                title: t`Walkthrough`,
                Icon: IconSparkle2,
                vimeoId: '1217964364',
                hasSound: true,
              },
            ]}
            playButtonAriaLabel={t`Watch members demo`}
          />
        </Section.Root>
        {renderActiveTabContent()}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
