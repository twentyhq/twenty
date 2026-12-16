import {
  SETTINGS_GENERAL_TAB_ID,
  SETTINGS_VARIABLES_TAB_ID,
} from 'twenty-shared/application';
import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsAppPreferencesGeneralTab } from '@/settings/app-preferences/components/SettingsAppPreferencesGeneralTab';
import { SettingsMyApplicationVariablesSaveButton } from '@/settings/app-preferences/components/SettingsMyApplicationVariablesSaveButton';
import { SettingsMyApplicationVariablesTab } from '@/settings/app-preferences/components/SettingsMyApplicationVariablesTab';
import { MY_APPLICATION_HEALTH_CHECK_RUNNER } from '@/settings/app-preferences/constants/MyApplicationHealthCheckRunner';
import { SETTINGS_APP_PREFERENCES_PAGE } from '@/settings/app-preferences/constants/SettingsAppPreferencesPage';
import { SETTINGS_APPLICATION_PREFERENCES_TAB_LIST_COMPONENT_ID } from '@/settings/app-preferences/constants/SettingsApplicationPreferencesTabListComponentId';
import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { SettingsApplicationHealthCheckBanner } from '@/settings/applications/components/SettingsApplicationHealthCheckBanner';
import { SettingsApplicationHealthCheckEffect } from '@/settings/applications/components/SettingsApplicationHealthCheckEffect';
import { getApplicationConfigurationTabId } from '@/settings/applications/utils/getApplicationConfigurationTabId';
import { getSettingsMenuItemLegacyTabIdRedirect } from '@/settings/applications/utils/getSettingsMenuItemLegacyTabIdRedirect';
import { getSettingsMenuItemTabId } from '@/settings/applications/utils/getSettingsMenuItemTabId';
import { hasApplicationVariablesTab } from '@/settings/applications/utils/hasApplicationVariablesTab';
import { useSettingsActiveTabId } from '@/settings/components/layout/useSettingsActiveTabId';
import type { SingleTabProps } from '@/ui/layout/tab-list/types/SingleTabProps';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import {
  getSettingsPath,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { IconInfoCircle, IconVariable } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { SettingsApplicationCustomSettingsSection } from '@/settings/applications/components/SettingsApplicationCustomSettingsSection';
import { SettingsApplicationMissingConfigurationBanner } from '@/settings/applications/components/SettingsApplicationMissingConfigurationBanner';
import { SettingsApplicationDetailPageLayout } from '@/settings/applications/components/SettingsApplicationDetailPageLayout';
import { SettingsApplicationStoppedBanner } from '@/settings/applications/components/SettingsApplicationStoppedBanner';
import { parseTabRouteHash } from '@/ui/layout/tab-list/utils/parseTabRouteHash';

type SettingsApplicationPreferencesDetailProps = {
  applicationWithPreferences: ApplicationWithPreferences;
};

export const SettingsApplicationPreferencesDetail = ({
  applicationWithPreferences: {
    application,
    settingsMenuItems,
    variables,
    missingRequiredVariables,
    connectionProviders,
  },
}: SettingsApplicationPreferencesDetailProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const navigate = useNavigate();
  const { search, hash } = useLocation();

  const hasMissingRequiredVariables = isNonEmptyArray(missingRequiredVariables);

  const hasVariablesTab = hasApplicationVariablesTab({
    settingsMenuItems,
    displayedApplicationVariables: variables,
  });

  const tabs: SingleTabProps[] = [
    {
      id: SETTINGS_GENERAL_TAB_ID,
      title: t`Overview`,
      Icon: IconInfoCircle,
    },
    ...(hasVariablesTab
      ? [
          {
            id: SETTINGS_VARIABLES_TAB_ID,
            title: t`Variables`,
            Icon: IconVariable,
          },
        ]
      : []),
    ...settingsMenuItems.map((settingsMenuItem) => ({
      id: getSettingsMenuItemTabId(settingsMenuItem),
      title: settingsMenuItem.title,
      Icon: getIcon(settingsMenuItem.icon, 'IconAdjustments'),
    })),
  ];

  const tabListComponentInstanceId = `${SETTINGS_APPLICATION_PREFERENCES_TAB_LIST_COMPONENT_ID}-${application.id}`;

  const activeTabId = useSettingsActiveTabId(
    tabListComponentInstanceId,
    tabs.map((tab) => tab.id),
  );

  const configurationLinks = tabs
    .filter((tab) => tab.id !== SETTINGS_GENERAL_TAB_ID)
    .map((tab) => ({
      id: tab.id,
      title: tab.title,
      Icon: tab.Icon,
      to: getSettingsPath(
        SettingsPath.AppPreferencesApp,
        { applicationId: application.id },
        undefined,
        tab.id,
      ),
    }));

  const appName = getApplicationDisplayName({
    application,
    currentWorkspace,
  });

  const configurationTabId = getApplicationConfigurationTabId({
    hasVariablesTab,
    settingsMenuItems,
  });

  const activeSettingsMenuItem = settingsMenuItems.find(
    (settingsMenuItem) =>
      getSettingsMenuItemTabId(settingsMenuItem) === activeTabId,
  );

  const legacyTabIdRedirect = getSettingsMenuItemLegacyTabIdRedirect({
    settingsMenuItems,
    hashTabId: parseTabRouteHash(hash).tabId,
  });

  if (isDefined(legacyTabIdRedirect)) {
    return (
      <Navigate to={{ search, hash: `#${legacyTabIdRedirect}` }} replace />
    );
  }

  const healthCheckBanner = !hasMissingRequiredVariables ? (
    <SettingsApplicationHealthCheckBanner
      applicationId={application.id}
      healthCheckFamilyState={
        MY_APPLICATION_HEALTH_CHECK_RUNNER.healthCheckFamilyState
      }
      fallbackLocation={
        activeTabId === SETTINGS_GENERAL_TAB_ID
          ? undefined
          : getSettingsPath(
              SettingsPath.AppPreferencesApp,
              { applicationId: application.id },
              undefined,
              SETTINGS_GENERAL_TAB_ID,
            )
      }
    />
  ) : null;

  return (
    <SettingsApplicationDetailPageLayout
      applicationId={application.id}
      displayName={appName}
      links={[
        {
          children: t`User`,
          href: getSettingsPath(SettingsPath.ProfilePage),
        },
        {
          children: t(SETTINGS_APP_PREFERENCES_PAGE.label),
          href: getSettingsPath(SettingsPath.AppPreferences),
        },
        { children: appName },
      ]}
      tabs={tabs}
      tabListComponentInstanceId={tabListComponentInstanceId}
      tabListAriaLabel={t`${appName} preferences`}
      actionButton={
        activeTabId === SETTINGS_VARIABLES_TAB_ID ? (
          <SettingsMyApplicationVariablesSaveButton
            application={application}
            variables={variables}
          />
        ) : undefined
      }
    >
      {isNonEmptyArray(missingRequiredVariables) &&
        isDefined(configurationTabId) && (
          <SettingsApplicationMissingConfigurationBanner
            missingApplicationVariables={missingRequiredVariables}
            onConfigure={() =>
              navigate(
                getSettingsPath(
                  SettingsPath.AppPreferencesApp,
                  { applicationId: application.id },
                  undefined,
                  configurationTabId,
                ),
              )
            }
          />
        )}
      {!hasMissingRequiredVariables && (
        <SettingsApplicationHealthCheckEffect
          key={application.id}
          applicationId={application.id}
          runner={MY_APPLICATION_HEALTH_CHECK_RUNNER}
        />
      )}
      {activeTabId !== SETTINGS_GENERAL_TAB_ID && healthCheckBanner}
      <SettingsApplicationStoppedBanner
        applicationUniversalIdentifier={application.universalIdentifier}
      />
      {activeTabId === SETTINGS_GENERAL_TAB_ID && (
        <SettingsAppPreferencesGeneralTab
          application={application}
          displayName={appName}
          connectionProviders={connectionProviders}
          settingsMenuItems={settingsMenuItems}
          configurationLinks={configurationLinks}
          healthCheckBanner={healthCheckBanner}
        />
      )}
      {activeTabId === SETTINGS_VARIABLES_TAB_ID && (
        <SettingsMyApplicationVariablesTab
          application={application}
          variables={variables}
        />
      )}
      {isDefined(activeSettingsMenuItem) && (
        <SettingsApplicationCustomSettingsSection
          frontComponentId={activeSettingsMenuItem.frontComponentId}
        />
      )}
    </SettingsApplicationDetailPageLayout>
  );
};
