import { CurrentApplicationContext } from '@/applications/contexts/CurrentApplicationContext';
import { useRefetchOnApplicationOperation } from '@/applications/hooks/useRefetchOnApplicationOperation';
import { useUpgradeApplication } from '@/marketplace/hooks/useUpgradeApplication';
import { useInstalledBuiltInAccountApp } from '@/settings/applications/hooks/useInstalledBuiltInAccountApp';
import { useUninstallApplication } from '@/settings/applications/hooks/useUninstallApplication';
import { getDisplayedWorkspaceApplicationVariables } from '@/settings/applications/utils/getDisplayedWorkspaceApplicationVariables';
import { getSettingsMenuItemsForScope } from '@/settings/applications/utils/getSettingsMenuItemsForScope';
import { getApplicationConfigurationTabId } from '@/settings/applications/utils/getApplicationConfigurationTabId';
import { getSettingsMenuItemLegacyTabIdRedirect } from '@/settings/applications/utils/getSettingsMenuItemLegacyTabIdRedirect';
import { getSettingsMenuItemTabId } from '@/settings/applications/utils/getSettingsMenuItemTabId';
import { hasApplicationVariablesTab } from '@/settings/applications/utils/hasApplicationVariablesTab';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { useSettingsActiveTabId } from '@/settings/components/layout/useSettingsActiveTabId';
import type { SingleTabProps } from '@/ui/layout/tab-list/types/SingleTabProps';
import { useMutation, useQuery } from '@apollo/client/react';
import { useCallback } from 'react';
import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import {
  SETTINGS_ACCESS_TAB_ID,
  SETTINGS_GENERAL_TAB_ID,
  SETTINGS_VARIABLES_TAB_ID,
} from 'twenty-shared/application';
import { SettingsPath } from 'twenty-shared/types';
import {
  getSettingsPath,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import {
  IconApps,
  IconDeviceFloppy,
  IconLock,
  IconInfoCircle,
  IconVariable,
} from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Button } from 'twenty-ui/primitives/input';
import {
  ApplicationRegistrationSourceType,
  ApplicationVariableScope,
  FindOneApplicationDocument,
  SettingsMenuItemScope,
  UpdateOneApplicationVariableDocument,
} from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';
import { SettingsApplicationHealthCheckBanner } from '@/settings/applications/components/SettingsApplicationHealthCheckBanner';
import { SettingsApplicationHealthCheckEffect } from '@/settings/applications/components/SettingsApplicationHealthCheckEffect';
import { WORKSPACE_APPLICATION_HEALTH_CHECK_RUNNER } from '@/settings/applications/constants/WorkspaceApplicationHealthCheckRunner';
import { useSaveApplicationVariablesAndRecheckHealth } from '@/settings/applications/hooks/useSaveApplicationVariablesAndRecheckHealth';
import { SettingsApplicationMissingConfigurationBanner } from '@/settings/applications/components/SettingsApplicationMissingConfigurationBanner';
import { SettingsApplicationLoadErrorBanner } from '@/settings/applications/components/SettingsApplicationLoadErrorBanner';
import { SettingsApplicationNotFound } from '~/pages/settings/applications/components/SettingsApplicationNotFound';
import { SettingsBuiltInAccountAppDetails } from '~/pages/settings/applications/SettingsBuiltInAccountAppDetails';
import { useApplicationVariablesDraft } from '@/settings/applications/hooks/useApplicationVariablesDraft';
import { SettingsApplicationCustomSettingsSection } from '@/settings/applications/components/SettingsApplicationCustomSettingsSection';
import { SettingsApplicationDetailGeneralTab } from '~/pages/settings/applications/tabs/SettingsApplicationDetailGeneralTab';
import { SettingsApplicationDetailVariablesTab } from '@/settings/applications/components/SettingsApplicationDetailVariablesTab';
import { SettingsApplicationDetailPageLayout } from '@/settings/applications/components/SettingsApplicationDetailPageLayout';
import { SettingsApplicationStoppedBanner } from '@/settings/applications/components/SettingsApplicationStoppedBanner';
import { SETTINGS_APPLICATIONS_TABS } from '@/settings/applications/constants/SettingsApplicationsTabs';
import { useApplicationOverview } from '@/settings/applications/hooks/useApplicationOverview';
import { getApplicationLookupStatus } from '~/pages/settings/applications/utils/getApplicationLookupStatus';
import { hasApplicationUpdate } from '@/settings/applications/utils/hasApplicationUpdate';
import { isUuidFormat } from '~/pages/settings/applications/utils/isUuidFormat';
import { getMissingRequiredApplicationVariables } from '@/settings/applications/utils/getMissingRequiredApplicationVariables';
import { parseTabRouteHash } from '@/ui/layout/tab-list/utils/parseTabRouteHash';
import { getSettingsMenuItemDisplayTitle } from '~/pages/settings/applications/utils/getSettingsMenuItemDisplayTitle';
import { useLingui } from '@lingui/react/macro';
import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { SettingsApplicationAccessTab } from '@/settings/applications/components/SettingsApplicationAccessTab';
import { SettingsOAuthClientAccessTab } from '@/settings/applications/components/SettingsOAuthClientAccessTab';
import { useOAuthClientAccess } from '@/settings/applications/hooks/useOAuthClientAccess';
import { useApplicationAccess } from '@/settings/applications/hooks/useApplicationAccess';

const APPLICATION_DETAIL_ID = 'application-detail-id';

export const SettingsApplicationDetails = () => {
  const { t } = useLingui();
  const { applicationId = '' } = useParams<{ applicationId: string }>();
  const { getIcon } = useIcons();
  const builtInAccountApp = useInstalledBuiltInAccountApp(applicationId);
  const { search, hash } = useLocation();

  const {
    data,
    error: applicationError,
    loading: isApplicationLoading,
    refetch,
  } = useQuery(FindOneApplicationDocument, {
    variables: { id: applicationId },
    skip: !isUuidFormat(applicationId),
  });

  useRefetchOnApplicationOperation({ applicationId, refetch });

  const application = data?.findOneApplication;

  const applicationLookupStatus = getApplicationLookupStatus({
    identifier: applicationId,
    isLoading: isApplicationLoading,
    error: applicationError,
    result: application,
  });
  const isNotFound = applicationLookupStatus === 'not-found';
  const isUnavailable = applicationLookupStatus === 'unavailable';

  const {
    marketplaceDetail: detail,
    description,
    coverImageUrl,
  } = useApplicationOverview({ application });

  const isMarketplaceApplication =
    detail?.sourceType === ApplicationRegistrationSourceType.NPM;

  const displayName =
    detail?.name ?? application?.name ?? t`Application details`;

  const handleUpgradeCompleted = useCallback(() => {
    void refetch();
  }, [refetch]);
  const { upgrade, isUpgrading, upgradeProgress } = useUpgradeApplication({
    universalIdentifier: application?.universalIdentifier,
    onCompleted: handleUpgradeCompleted,
  });

  const sourceType = application?.applicationRegistration?.sourceType;
  const currentVersion = application?.version;
  const latestAvailableVersion =
    detail?.latestAvailableVersion ??
    application?.applicationRegistration?.latestAvailableVersion;

  const hasUpdate = hasApplicationUpdate({
    sourceType,
    currentVersion,
    latestAvailableVersion,
  });

  const handleUpgrade = async () => {
    if (!isDefined(latestAvailableVersion)) {
      return;
    }

    await upgrade(latestAvailableVersion);
  };

  const navigate = useNavigateSettings();
  const redirect = useNavigate();
  const handleUninstallCompleted = useCallback(() => {
    navigate(SettingsPath.Applications);
  }, [navigate]);
  const { uninstall, isUninstalling, uninstallProgress } =
    useUninstallApplication({
      universalIdentifier: application?.universalIdentifier,
      onCompleted: handleUninstallCompleted,
    });

  const displayedApplicationVariables =
    getDisplayedWorkspaceApplicationVariables(
      application?.applicationVariables ?? [],
    );

  const [updateOneApplicationVariable] = useMutation(
    UpdateOneApplicationVariableDocument,
  );

  const {
    draftApplicationVariables,
    setApplicationVariableValue,
    clearApplicationVariableValue,
    hasUnsavedApplicationVariables,
    saveApplicationVariables,
    isSavingApplicationVariables,
  } = useApplicationVariablesDraft({
    applicationId,
    scope: ApplicationVariableScope.WORKSPACE,
    applicationVariables: displayedApplicationVariables,
    updateApplicationVariable: ({ key, value }) =>
      updateOneApplicationVariable({
        variables: { key, value, applicationId },
      }),
    refetchApplicationVariables: refetch,
  });

  const workspaceSettingsMenuItems = getSettingsMenuItemsForScope({
    // Apps installed before this slug was reserved can still declare it: the built-in tab wins
    settingsMenuItems: (application?.settingsMenuItems ?? []).filter(
      ({ slug }) => slug !== SETTINGS_ACCESS_TAB_ID,
    ),
    scope: SettingsMenuItemScope.WORKSPACE,
  });

  const missingRequiredApplicationVariables =
    getMissingRequiredApplicationVariables(displayedApplicationVariables);

  const hasVariablesTab = hasApplicationVariablesTab({
    settingsMenuItems: workspaceSettingsMenuItems,
    displayedApplicationVariables,
  });

  const hasMissingRequiredVariables = isNonEmptyArray(
    missingRequiredApplicationVariables,
  );

  const { saveApplicationVariablesAndRecheckHealth } =
    useSaveApplicationVariablesAndRecheckHealth({
      applicationId,
      runner: WORKSPACE_APPLICATION_HEALTH_CHECK_RUNNER,
      saveApplicationVariables,
    });

  const grantAccess = useApplicationAccess({
    grantRoleId: application?.grantRoleId,
    requestedRoleId: application?.requestedRoleId,
    sourceType,
  });
  const oAuthClientAccess = useOAuthClientAccess({ application });
  const applicationAccess = oAuthClientAccess.hasAccessTab
    ? oAuthClientAccess
    : grantAccess;

  const tabs: SingleTabProps[] = [
    { id: SETTINGS_GENERAL_TAB_ID, title: t`Overview`, Icon: IconInfoCircle },
    ...(applicationAccess.hasAccessTab
      ? [{ id: SETTINGS_ACCESS_TAB_ID, title: t`Access`, Icon: IconLock }]
      : []),
    ...(hasVariablesTab
      ? [
          {
            id: SETTINGS_VARIABLES_TAB_ID,
            title: t`Variables`,
            Icon: IconVariable,
          },
        ]
      : []),
    ...workspaceSettingsMenuItems.map((settingsMenuItem) => ({
      id: getSettingsMenuItemTabId(settingsMenuItem),
      title: getSettingsMenuItemDisplayTitle({
        applicationUniversalIdentifier: application?.universalIdentifier ?? '',
        frontComponents: application?.frontComponents ?? [],
        settingsMenuItem,
      }),
      Icon: getIcon(settingsMenuItem.icon, 'IconAdjustments'),
    })),
  ];

  const activeTabId = useSettingsActiveTabId(
    APPLICATION_DETAIL_ID,
    tabs.map((tab) => tab.id),
  );

  const configurationLinks = tabs
    .filter((tab) => tab.id !== SETTINGS_GENERAL_TAB_ID)
    .map((tab) => ({
      id: tab.id,
      title: tab.title,
      Icon: tab.Icon,
      to: getSettingsPath(
        SettingsPath.ApplicationDetail,
        { applicationId },
        undefined,
        tab.id,
      ),
    }));

  const configurationTabId = getApplicationConfigurationTabId({
    hasVariablesTab,
    settingsMenuItems: workspaceSettingsMenuItems,
  });

  const configurationTabLocation = isDefined(configurationTabId)
    ? getSettingsPath(
        SettingsPath.ApplicationDetail,
        { applicationId },
        undefined,
        configurationTabId,
      )
    : undefined;

  const goToConfigurationTab = isDefined(configurationTabLocation)
    ? () => redirect(configurationTabLocation)
    : undefined;

  const healthCheckBanner =
    isDefined(application) && !hasMissingRequiredVariables ? (
      <SettingsApplicationHealthCheckBanner
        applicationId={applicationId}
        healthCheckFamilyState={
          WORKSPACE_APPLICATION_HEALTH_CHECK_RUNNER.healthCheckFamilyState
        }
        fallbackLocation={configurationTabLocation}
      />
    ) : null;

  const renderActiveTabContent = () => {
    if (isUnavailable) {
      return (
        <SettingsApplicationLoadErrorBanner
          onRetry={() => refetch().catch(() => undefined)}
        />
      );
    }

    if (isNotFound) {
      return (
        <SettingsApplicationNotFound
          message={t`This application is not installed on this workspace. It may have been uninstalled or the link is incorrect.`}
          linkTo={getSettingsPath(
            SettingsPath.Applications,
            undefined,
            undefined,
            SETTINGS_APPLICATIONS_TABS.TABS_IDS.INSTALLED,
          )}
          linkLabel={t`See installed applications`}
          LinkIcon={IconApps}
        />
      );
    }

    if (!isDefined(application)) {
      return <SettingsSectionSkeletonLoader />;
    }

    switch (activeTabId) {
      case SETTINGS_GENERAL_TAB_ID:
        return (
          <SettingsApplicationDetailGeneralTab
            application={application}
            displayName={displayName}
            description={description}
            coverImageUrl={coverImageUrl}
            healthCheckBanner={healthCheckBanner}
            marketplaceUniversalIdentifier={detail?.universalIdentifier}
            isMarketplaceApplication={isMarketplaceApplication}
            hasUpdate={hasUpdate}
            latestAvailableVersion={latestAvailableVersion ?? undefined}
            configurationLinks={configurationLinks}
            onUpgrade={handleUpgrade}
            isUpgrading={isUpgrading}
            upgradeProgress={upgradeProgress}
            onUninstall={uninstall}
            isUninstalling={isUninstalling}
            uninstallProgress={uninstallProgress}
          />
        );
      case SETTINGS_ACCESS_TAB_ID:
        if (oAuthClientAccess.hasAccessTab) {
          return (
            <SettingsOAuthClientAccessTab
              applicationName={displayName}
              operations={oAuthClientAccess.operations}
              onOperationsChange={oAuthClientAccess.setOperations}
            />
          );
        }

        return isDefined(application.grantRoleId) ? (
          <SettingsApplicationAccessTab
            applicationName={displayName}
            grantRoleId={application.grantRoleId}
            requestedRoleId={application.requestedRoleId}
          />
        ) : (
          <></>
        );
      case SETTINGS_VARIABLES_TAB_ID:
        return (
          <SettingsApplicationDetailVariablesTab
            applicationVariables={draftApplicationVariables}
            onVariableChange={setApplicationVariableValue}
            onVariableClear={clearApplicationVariableValue}
          />
        );
      default: {
        const activeSettingsMenuItem = workspaceSettingsMenuItems.find(
          (settingsMenuItem) =>
            getSettingsMenuItemTabId(settingsMenuItem) === activeTabId,
        );

        if (!isDefined(activeSettingsMenuItem)) {
          return <></>;
        }

        return (
          <SettingsApplicationCustomSettingsSection
            frontComponentId={activeSettingsMenuItem.frontComponentId}
          />
        );
      }
    }
  };

  const renderActionButton = () => {
    if (activeTabId === SETTINGS_VARIABLES_TAB_ID) {
      return (
        <Button
          startIcon={<IconDeviceFloppy />}
          variant="solid"
          color="accent"
          size="sm"
          onClick={saveApplicationVariablesAndRecheckHealth}
          disabled={
            !hasUnsavedApplicationVariables || isSavingApplicationVariables
          }
        >{t`Save settings`}</Button>
      );
    }

    if (activeTabId === SETTINGS_ACCESS_TAB_ID && applicationAccess.isDirty) {
      return (
        <SaveAndCancelButtons
          onSave={applicationAccess.saveAccess}
          onCancel={applicationAccess.cancelAccess}
          isLoading={applicationAccess.isSaving}
        />
      );
    }

    return undefined;
  };

  const legacyTabIdRedirect = getSettingsMenuItemLegacyTabIdRedirect({
    settingsMenuItems: workspaceSettingsMenuItems,
    hashTabId: parseTabRouteHash(hash).tabId,
  });

  if (isDefined(legacyTabIdRedirect)) {
    return (
      <Navigate to={{ search, hash: `#${legacyTabIdRedirect}` }} replace />
    );
  }

  if (isDefined(builtInAccountApp)) {
    return (
      <SettingsBuiltInAccountAppDetails builtInAccountApp={builtInAccountApp} />
    );
  }

  return (
    <CurrentApplicationContext.Provider value={application?.id ?? null}>
      <SettingsApplicationDetailPageLayout
        applicationId={application?.id}
        logoUrl={application?.logoUrl}
        displayName={displayName}
        links={[
          {
            children: t`Workspace`,
            href: getSettingsPath(SettingsPath.General),
          },
          {
            children: t`Apps`,
            href: getSettingsPath(SettingsPath.Applications),
          },
          { children: displayName },
        ]}
        tabs={tabs}
        tabListComponentInstanceId={APPLICATION_DETAIL_ID}
        tabListAriaLabel={t`Application details`}
        actionButton={renderActionButton()}
      >
        {isNonEmptyArray(missingRequiredApplicationVariables) &&
          isDefined(goToConfigurationTab) && (
            <SettingsApplicationMissingConfigurationBanner
              missingApplicationVariables={missingRequiredApplicationVariables}
              onConfigure={goToConfigurationTab}
            />
          )}
        {isDefined(application) && !hasMissingRequiredVariables && (
          <SettingsApplicationHealthCheckEffect
            key={`${applicationId}-${application.healthCheckLogicFunctionId}`}
            applicationId={applicationId}
            runner={WORKSPACE_APPLICATION_HEALTH_CHECK_RUNNER}
          />
        )}
        {activeTabId !== SETTINGS_GENERAL_TAB_ID && healthCheckBanner}
        <SettingsApplicationStoppedBanner
          applicationUniversalIdentifier={application?.universalIdentifier}
        />
        {renderActiveTabContent()}
      </SettingsApplicationDetailPageLayout>
    </CurrentApplicationContext.Provider>
  );
};
