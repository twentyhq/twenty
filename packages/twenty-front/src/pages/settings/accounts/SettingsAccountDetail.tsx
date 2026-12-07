import { SETTINGS_GENERAL_TAB_ID } from 'twenty-shared/application';
import { SettingsAccountsCalendarChannelDetails } from '@/settings/accounts/components/SettingsAccountsCalendarChannelDetails';
import { SettingsMyApplicationVariablesSaveButton } from '@/settings/app-preferences/components/SettingsMyApplicationVariablesSaveButton';
import { SettingsMyApplicationVariablesTab } from '@/settings/app-preferences/components/SettingsMyApplicationVariablesTab';
import { MY_APPLICATION_HEALTH_CHECK_RUNNER } from '@/settings/app-preferences/constants/MyApplicationHealthCheckRunner';
import { SETTINGS_APP_PREFERENCES_TAB_IDS } from '@/settings/app-preferences/constants/SettingsAppPreferencesTabIds';
import { SettingsConnectedAccountName } from '@/settings/accounts/components/SettingsConnectedAccountName';
import { SETTINGS_ACCOUNT_GROUP_TAB_LIST_COMPONENT_ID } from '@/settings/app-preferences/constants/SettingsAccountGroupTabListComponentId';
import { SETTINGS_APP_PREFERENCES_PAGE } from '@/settings/app-preferences/constants/SettingsAppPreferencesPage';
import { useAccountGroupApplicationSettingsTabs } from '@/settings/app-preferences/hooks/useAccountGroupApplicationSettingsTabs';
import { useMyAccountGroups } from '@/settings/app-preferences/hooks/useMyAccountGroups';
import { getConnectedAccountSettingsChannels } from '@/settings/app-preferences/utils/getConnectedAccountSettingsChannels';
import { SettingsApplicationCustomSettingsSection } from '@/settings/applications/components/SettingsApplicationCustomSettingsSection';
import { SettingsApplicationHealthCheckBanner } from '@/settings/applications/components/SettingsApplicationHealthCheckBanner';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { SettingsSkeletonLoader } from '@/settings/components/SettingsSkeletonLoader';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { useSettingsActiveTabId } from '@/settings/components/layout/useSettingsActiveTabId';
import { useLingui } from '@lingui/react/macro';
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
  const {
    applicationSettingsTabs,
    loading: applicationSettingsTabsLoading,
    refetchApplicationsWithPreferences,
  } = useAccountGroupApplicationSettingsTabs(group);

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

  const activeVariablesTab = isDefined(
    activeApplicationSettingsTab?.frontComponentId,
  )
    ? undefined
    : activeApplicationSettingsTab;

  if (!loading && !applicationSettingsTabsLoading && tabs.length === 0) {
    return (
      <Navigate to={getSettingsPath(SettingsPath.AppPreferences)} replace />
    );
  }

  if (!isDefined(group)) {
    return <SettingsSkeletonLoader />;
  }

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

    if (isDefined(activeApplicationSettingsTab?.frontComponentId)) {
      return (
        <SettingsApplicationCustomSettingsSection
          frontComponentId={activeApplicationSettingsTab.frontComponentId}
        />
      );
    }

    if (isDefined(activeVariablesTab)) {
      const { applicationWithPreferences } = activeVariablesTab;
      const applicationId = applicationWithPreferences.application.id;

      return (
        <>
          <SettingsApplicationHealthCheckBanner
            applicationId={applicationId}
            healthCheckFamilyState={
              MY_APPLICATION_HEALTH_CHECK_RUNNER.healthCheckFamilyState
            }
            fallbackLocation={getSettingsPath(
              SettingsPath.AppPreferencesApp,
              { applicationId },
              undefined,
              SETTINGS_GENERAL_TAB_ID,
            )}
          />
          <SettingsMyApplicationVariablesTab
            applicationWithPreferences={applicationWithPreferences}
            refetchApplicationsWithPreferences={
              refetchApplicationsWithPreferences
            }
          />
        </>
      );
    }

    return <SettingsSectionSkeletonLoader />;
  };

  return (
    <SettingsPageLayout
      title={
        <SettingsConnectedAccountName
          connectedAccount={
            group.builtInAccount ?? group.appAccounts[0] ?? group
          }
        />
      }
      links={[
        {
          children: t`User`,
          href: getSettingsPath(SettingsPath.ProfilePage),
        },
        {
          children: t(SETTINGS_APP_PREFERENCES_PAGE.label),
          href: getSettingsPath(
            SettingsPath.AppPreferences,
            undefined,
            undefined,
            SETTINGS_APP_PREFERENCES_TAB_IDS.ACCOUNTS,
          ),
        },
        { children: group.handle },
      ]}
      actionButton={
        isDefined(activeVariablesTab) ? (
          <SettingsMyApplicationVariablesSaveButton
            applicationWithPreferences={
              activeVariablesTab.applicationWithPreferences
            }
            refetchApplicationsWithPreferences={
              refetchApplicationsWithPreferences
            }
          />
        ) : undefined
      }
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
