import { SettingsAccountsCalendarChannelDetails } from '@/settings/accounts/components/SettingsAccountsCalendarChannelDetails';
import { SETTINGS_APP_PREFERENCES_TAB_IDS } from '@/settings/app-preferences/constants/SettingsAppPreferencesTabIds';
import { SettingsConnectedAccountName } from '@/settings/accounts/components/SettingsConnectedAccountName';
import { SETTINGS_ACCOUNT_GROUP_TAB_LIST_COMPONENT_ID } from '@/settings/app-preferences/constants/SettingsAccountGroupTabListComponentId';
import { useAccountGroupApplicationSettingsTabs } from '@/settings/app-preferences/hooks/useAccountGroupApplicationSettingsTabs';
import { useApplicationsWithPreferences } from '@/settings/app-preferences/hooks/useApplicationsWithPreferences';
import { useMyAccountGroups } from '@/settings/app-preferences/hooks/useMyAccountGroups';
import { getAccountGroupConnectionProviderLogoUrl } from '@/settings/app-preferences/utils/getAccountGroupConnectionProviderLogoUrl';
import { getConnectedAccountSettingsChannels } from '@/settings/app-preferences/utils/getConnectedAccountSettingsChannels';
import { SettingsApplicationCustomSettingsSection } from '@/settings/applications/components/SettingsApplicationCustomSettingsSection';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { SettingsSkeletonLoader } from '@/settings/components/SettingsSkeletonLoader';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { useSettingsActiveTabId } from '@/settings/components/layout/useSettingsActiveTabId';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { Navigate, useParams } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { IconCalendarEvent, IconMail } from 'twenty-ui/icon';
import { SettingsAppPreferencesSelectedMessageChannelDetails } from '~/pages/settings/accounts/SettingsAppPreferencesSelectedMessageChannelDetails';

export const SettingsAccountDetail = () => {
  const { t } = useLingui();
  const { connectedAccountId } = useParams<{ connectedAccountId: string }>();
  const { groups, loading } = useMyAccountGroups();
  const tabListComponentInstanceId = `${SETTINGS_ACCOUNT_GROUP_TAB_LIST_COMPONENT_ID}-${connectedAccountId}`;

  const group = groups.find((candidate) => candidate.id === connectedAccountId);
  const { messageChannel, calendarChannel } =
    getConnectedAccountSettingsChannels(group?.builtInAccount);
  const { applicationSettingsTabs, loading: applicationSettingsTabsLoading } =
    useAccountGroupApplicationSettingsTabs(group);
  const { applicationsWithPreferences } = useApplicationsWithPreferences();

  const tabs = [
    isDefined(messageChannel)
      ? { id: 'emails', title: t`Emails`, Icon: IconMail }
      : undefined,
    isDefined(calendarChannel)
      ? { id: 'calendar', title: t`Calendar`, Icon: IconCalendarEvent }
      : undefined,
    ...applicationSettingsTabs.map(({ tab }) => tab),
  ].filter(isDefined);

  const activeTabId = useSettingsActiveTabId(
    tabListComponentInstanceId,
    tabs.map((tab) => tab.id),
  );

  const activeApplicationSettingsTab = applicationSettingsTabs.find(
    ({ tab }) => tab.id === activeTabId,
  );

  if (!loading && !applicationSettingsTabsLoading && tabs.length === 0) {
    return (
      <Navigate to={getSettingsPath(SettingsPath.AppPreferences)} replace />
    );
  }

  if (!isDefined(group)) {
    return <SettingsSkeletonLoader />;
  }

  const account = group.builtInAccount ?? group.appAccounts[0];
  const accountLabel = isNonEmptyString(account.name)
    ? account.name
    : group.handle;

  const renderContent = () => {
    if (activeTabId === 'emails' && isDefined(messageChannel)) {
      return (
        <SettingsAppPreferencesSelectedMessageChannelDetails
          messageChannel={messageChannel}
        />
      );
    }

    if (activeTabId === 'calendar' && isDefined(calendarChannel)) {
      return (
        <SettingsAccountsCalendarChannelDetails
          calendarChannel={calendarChannel}
        />
      );
    }

    if (isDefined(activeApplicationSettingsTab)) {
      return (
        <SettingsApplicationCustomSettingsSection
          frontComponentId={activeApplicationSettingsTab.frontComponentId}
        />
      );
    }

    return <SettingsSectionSkeletonLoader />;
  };

  const connectedAccountName = (
    <SettingsConnectedAccountName
      connectedAccount={account}
      connectionProviderLogoUrl={getAccountGroupConnectionProviderLogoUrl({
        group,
        applicationsWithPreferences,
      })}
    />
  );

  return (
    <SettingsPageLayout
      title={connectedAccountName}
      pageTitle={accountLabel}
      links={[
        {
          children: t`User`,
          href: getSettingsPath(SettingsPath.ProfilePage),
        },
        {
          children: t`Apps preferences`,
          href: getSettingsPath(
            SettingsPath.AppPreferences,
            undefined,
            undefined,
            SETTINGS_APP_PREFERENCES_TAB_IDS.ACCOUNTS,
          ),
        },
        { children: connectedAccountName },
      ]}
      secondaryBar={
        tabs.length > 0 ? (
          <SettingsTabBar
            aria-label={t`Account settings`}
            tabs={tabs}
            componentInstanceId={tabListComponentInstanceId}
          />
        ) : undefined
      }
    >
      <SettingsPageContainer>{renderContent()}</SettingsPageContainer>
    </SettingsPageLayout>
  );
};
