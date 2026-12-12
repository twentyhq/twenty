import { useIsInboxWebPushEnabled } from '@/inbox/hooks/useIsInboxWebPushEnabled';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { useSettingsActiveTabId } from '@/settings/components/layout/useSettingsActiveTabId';
import { SettingsExperienceNotificationsTab } from '@/settings/experience/components/SettingsExperienceNotificationsTab';
import { SETTINGS_EXPERIENCE_PAGE } from '@/settings/experience/constants/SettingsExperiencePage';
import { SETTINGS_EXPERIENCE_TABS } from '@/settings/experience/constants/SettingsExperienceTabs';
import { Trans, useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { IconBell } from 'twenty-ui/icon';
import { SettingsExperienceGeneralTab } from '~/pages/settings/profile/appearance/components/SettingsExperienceGeneralTab';

export const SettingsExperience = () => {
  const { t } = useLingui();
  const pageLabel = t(SETTINGS_EXPERIENCE_PAGE.label);
  const isInboxWebPushEnabled = useIsInboxWebPushEnabled();

  const tabs = [
    ...Object.entries(SETTINGS_EXPERIENCE_PAGE.tabs).map(([id, tab]) => ({
      id,
      title: t(tab.label),
      Icon: tab.Icon,
    })),
    ...(isInboxWebPushEnabled
      ? [
          {
            id: SETTINGS_EXPERIENCE_TABS.TABS_IDS.NOTIFICATIONS,
            title: t`Notifications`,
            Icon: IconBell,
          },
        ]
      : []),
  ];

  const activeTabId = useSettingsActiveTabId(
    SETTINGS_EXPERIENCE_TABS.COMPONENT_INSTANCE_ID,
    tabs.map((tab) => tab.id),
  );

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
      secondaryBar={
        tabs.length > 1 ? (
          <SettingsTabBar
            aria-label={pageLabel}
            tabs={tabs}
            componentInstanceId={SETTINGS_EXPERIENCE_TABS.COMPONENT_INSTANCE_ID}
          />
        ) : undefined
      }
    >
      <SettingsPageContainer>
        {activeTabId === SETTINGS_EXPERIENCE_TABS.TABS_IDS.NOTIFICATIONS ? (
          <SettingsExperienceNotificationsTab />
        ) : (
          <SettingsExperienceGeneralTab />
        )}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
