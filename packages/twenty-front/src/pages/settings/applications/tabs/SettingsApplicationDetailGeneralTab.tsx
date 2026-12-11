import { ToastOnQueryErrorEffect } from '@/apollo/components/ToastOnQueryErrorEffect';
import { useApplicationsWithPreferences } from '@/settings/app-preferences/hooks/useApplicationsWithPreferences';
import { formatQueueJobProgressLabel } from '@/queue-job/utils/formatQueueJobProgressLabel';
import { isOAuthOnlyApplication } from '@/settings/applications/utils/isOAuthOnlyApplication';
import { SettingsApplicationConnectedMembersSection } from '@/settings/applications/components/SettingsApplicationConnectedMembersSection';
import {
  type SettingsApplicationConfigurationLink,
  SettingsApplicationConfigurationSection,
} from '@/settings/applications/components/SettingsApplicationConfigurationSection';
import { SettingsApplicationContentSummarySection } from '@/settings/applications/components/SettingsApplicationContentSummarySection';
import { useInstalledApplicationContent } from '@/settings/applications/hooks/useInstalledApplicationContent';
import { SettingsApplicationOverviewCard } from '@/settings/applications/components/SettingsApplicationOverviewCard';
import { SettingsApplicationMoreActionsDropdown } from '@/settings/applications/components/SettingsApplicationMoreActionsDropdown';
import { SettingsApplicationIframeMediaPermissionsSection } from '@/settings/applications/components/SettingsApplicationIframeMediaPermissionsSection';
import { SettingsApplicationPendingPermissionsSection } from '@/settings/applications/components/SettingsApplicationPendingPermissionsSection';
import { SettingsAdvancedSections } from '@/settings/advanced-sections/components/SettingsAdvancedSections';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { isNonEmptyString } from '@sniptt/guards';
import { SettingsPath } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import {
  IconArrowUp,
  IconInfoCircle,
  IconShoppingBag,
  IconUser,
} from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { Section } from 'twenty-ui/components/layout';
import {
  type Application,
  FeatureFlagKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';
import { SettingsApplicationAutoUpdateSection } from '~/pages/settings/applications/tabs/SettingsApplicationAutoUpdateSection';
import { SettingsApplicationConnectionsSection } from '~/pages/settings/applications/tabs/SettingsApplicationConnectionsSection';
import { SettingsApplicationFunctionDomainSection } from '~/pages/settings/applications/tabs/SettingsApplicationFunctionDomainSection';
import { applicationHasHttpTriggeredFunctions } from '~/pages/settings/applications/utils/applicationHasHttpTriggeredFunctions';
import { isUpgradableApplicationSourceType } from '@/settings/applications/utils/isUpgradableApplicationSourceType';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

type SettingsApplicationDetailGeneralTabProps = {
  application: Pick<
    Application,
    | 'id'
    | 'logoUrl'
    | 'autoUpgrade'
    | 'canBeUninstalled'
    | 'functionsBaseUrl'
    | 'primaryPublicDomainId'
    | 'isUninstallBlockedByOtherWorkspaceInstallations'
    | 'applicationRegistration'
    | 'logicFunctions'
    | 'requestedIframeMediaPermissions'
    | 'grantedIframeMediaPermissions'
    | 'version'
    | 'pendingPermissions'
  >;
  displayName: string;
  description?: string;
  coverImageUrl?: string;
  healthCheckBanner?: ReactNode;
  marketplaceUniversalIdentifier?: string;
  isMarketplaceApplication: boolean;
  hasUpdate: boolean;
  latestAvailableVersion?: string;
  configurationLinks: SettingsApplicationConfigurationLink[];
  onUpgrade: () => void;
  isUpgrading: boolean;
  upgradeProgress?: number;
  onUninstall: () => void;
  isUninstalling: boolean;
  uninstallProgress?: number;
};

export const SettingsApplicationDetailGeneralTab = ({
  application,
  displayName,
  description,
  coverImageUrl,
  healthCheckBanner,
  marketplaceUniversalIdentifier,
  isMarketplaceApplication,
  hasUpdate,
  latestAvailableVersion,
  configurationLinks,
  onUpgrade,
  isUpgrading,
  upgradeProgress,
  onUninstall,
  isUninstalling,
  uninstallProgress,
}: SettingsApplicationDetailGeneralTabProps) => {
  const { t } = useLingui();
  const isApplicationGrantApprovalEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_APPLICATION_GRANT_APPROVAL_ENABLED,
  );
  const navigateSettings = useNavigateSettings();

  const canManageApplications = useHasPermissionFlag(
    PermissionFlagType.APPLICATIONS,
  );

  const canAccessApplicationPreferences = useHasPermissionFlag(
    PermissionFlagType.CONNECTED_ACCOUNTS,
  );

  const { applicationsWithPreferences } = useApplicationsWithPreferences({
    shouldSkip: !canAccessApplicationPreferences,
  });

  const hasApplicationPreferences =
    canAccessApplicationPreferences &&
    applicationsWithPreferences.some(
      (applicationWithPreferences) =>
        applicationWithPreferences.application.id === application.id,
    );

  const { content, error: contentError } = useInstalledApplicationContent({
    applicationId: application.id,
  });

  const isUpgradable = isUpgradableApplicationSourceType(
    application.applicationRegistration?.sourceType,
  );

  const hasHttpTriggeredFunctions =
    applicationHasHttpTriggeredFunctions(application);

  const advancedSectionLabels = [
    isUpgradable ? t`Auto update` : undefined,
    hasHttpTriggeredFunctions ? t`App URL` : undefined,
  ].filter(isNonEmptyString);

  const displayedUpgradeProgress = formatQueueJobProgressLabel(
    upgradeProgress ?? 0,
  );

  const MarketplaceLinkIcon = isMarketplaceApplication
    ? IconShoppingBag
    : IconInfoCircle;

  const marketplaceLink = isNonEmptyString(marketplaceUniversalIdentifier)
    ? {
        label: isMarketplaceApplication
          ? t`View in marketplace`
          : t`See app page`,
        Icon: <MarketplaceLinkIcon />,
        onClick: () =>
          navigateSettings(SettingsPath.AvailableApplicationDetail, {
            availableApplicationId: marketplaceUniversalIdentifier,
          }),
      }
    : undefined;

  const shouldShowMarketplaceLinkInMenu =
    isDefined(marketplaceLink) && hasApplicationPreferences;

  const canUninstall = canManageApplications && application.canBeUninstalled;

  const actions = [
    ...(isDefined(marketplaceLink) && !shouldShowMarketplaceLinkInMenu
      ? [
          <Button
            key="see"
            startIcon={marketplaceLink.Icon}
            variant="outline"
            size="sm"
            onClick={marketplaceLink.onClick}
          >
            {marketplaceLink.label}
          </Button>,
        ]
      : []),
    ...(hasApplicationPreferences
      ? [
          <Button
            key="preferences"
            startIcon={<IconUser />}
            variant="outline"
            size="sm"
            onClick={() =>
              navigateSettings(SettingsPath.AppPreferencesApp, {
                applicationId: application.id,
              })
            }
          >
            {t`Open app preferences`}
          </Button>,
        ]
      : []),
    ...(canManageApplications && hasUpdate
      ? [
          <Button
            key="upgrade"
            startIcon={<IconArrowUp />}
            variant="outline"
            size="sm"
            onClick={onUpgrade}
            loading={isUpgrading}
            loadingPosition="end"
          >
            {isUpgrading
              ? t`Upgrading ${displayedUpgradeProgress}`
              : t`Upgrade to ${latestAvailableVersion ?? ''}`}
          </Button>,
        ]
      : []),
    ...(shouldShowMarketplaceLinkInMenu || canUninstall
      ? [
          <SettingsApplicationMoreActionsDropdown
            key="more"
            applicationId={application.id}
            links={shouldShowMarketplaceLinkInMenu ? [marketplaceLink] : []}
            onUninstall={canUninstall ? onUninstall : undefined}
            isUninstalling={isUninstalling}
            uninstallProgress={uninstallProgress}
            uninstallDisabledReason={
              application.isUninstallBlockedByOtherWorkspaceInstallations
                ? t`Other workspaces rely on this app's server route, which is served from this workspace. Transfer the app ownership to another workspace where it is installed, or uninstall it from all other workspaces, before uninstalling it here.`
                : undefined
            }
          />,
        ]
      : []),
  ];

  return (
    <>
      <Section.Root>
        <SettingsApplicationOverviewCard
          applicationId={application.id}
          logoUrl={application.logoUrl}
          displayName={displayName}
          description={description}
          coverImageUrl={coverImageUrl}
          actions={isNonEmptyArray(actions) ? actions : undefined}
        />
      </Section.Root>
      {healthCheckBanner}
      {isApplicationGrantApprovalEnabled &&
        isDefined(application.version) &&
        isDefined(application.pendingPermissions) && (
          <SettingsApplicationPendingPermissionsSection
            applicationId={application.id}
            version={application.version}
            pendingPermissions={application.pendingPermissions}
          />
        )}
      {isNonEmptyArray(configurationLinks) && (
        <SettingsApplicationConfigurationSection
          applicationName={displayName}
          links={configurationLinks}
        />
      )}
      <ToastOnQueryErrorEffect error={contentError} />
      {isDefined(content) && (
        <SettingsApplicationContentSummarySection
          applicationName={displayName}
          content={content}
          location={{ kind: 'installed', applicationId: application.id }}
        />
      )}
      {canManageApplications && (
        <SettingsApplicationIframeMediaPermissionsSection
          key={application.id}
          applicationId={application.id}
          applicationName={displayName}
          requestedPermissions={application.requestedIframeMediaPermissions}
          grantedPermissions={application.grantedIframeMediaPermissions}
        />
      )}
      {canManageApplications && isOAuthOnlyApplication(application) && (
        <SettingsApplicationConnectedMembersSection
          applicationId={application.id}
        />
      )}
      <SettingsApplicationConnectionsSection applicationId={application.id} />
      {isNonEmptyArray(advancedSectionLabels) && (
        <SettingsAdvancedSections sectionLabels={advancedSectionLabels}>
          {isUpgradable && (
            <SettingsApplicationAutoUpdateSection
              applicationId={application.id}
              autoUpgrade={application.autoUpgrade}
            />
          )}
          {hasHttpTriggeredFunctions && (
            <SettingsApplicationFunctionDomainSection
              applicationId={application.id}
              applicationFunctionsBaseUrl={application.functionsBaseUrl}
              primaryPublicDomainId={application.primaryPublicDomainId}
            />
          )}
        </SettingsAdvancedSections>
      )}
    </>
  );
};
