import { AppChip } from '@/applications/components/AppChip';
import { CurrentApplicationContext } from '@/applications/contexts/CurrentApplicationContext';
import { getCustomApplicationDescription } from '@/applications/utils/getCustomApplicationDescription';
import { getCustomApplicationReadme } from '@/applications/utils/getCustomApplicationReadme';
import { getStandardApplicationDescription } from '@/applications/utils/getStandardApplicationDescription';
import { getStandardApplicationReadme } from '@/applications/utils/getStandardApplicationReadme';
import { isTwentyStandardApplication } from '@/applications/utils/isTwentyStandardApplication';
import { isWorkspaceCustomApplication } from '@/applications/utils/isWorkspaceCustomApplication';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsApplicationInstallPermissionValidationModal } from '@/marketplace/components/SettingsApplicationInstallPermissionValidationModal';
import { useCopyMarketplaceAppLink } from '@/marketplace/hooks/useCopyMarketplaceAppLink';
import { useInstallMarketplaceAppWithPermissionValidation } from '@/marketplace/hooks/useInstallMarketplaceAppWithPermissionValidation';
import { useNavigateToInstalledApplication } from '@/marketplace/hooks/useNavigateToInstalledApplication';
import { useFormatApplicationBillingPriceAmount } from '@/marketplace/hooks/useFormatApplicationBillingPriceAmount';
import { buildApplicationPricingLines } from '@/marketplace/utils/buildApplicationPricingLines';
import { getMarketplaceAppDefaultRoleManifest } from '@/marketplace/utils/getMarketplaceAppDefaultRoleManifest';
import { useMarketplaceApplicationContentLink } from '@/settings/applications/hooks/useMarketplaceApplicationContentLink';
import { SettingsApplicationActionButton } from '@/settings/applications/components/SettingsApplicationActionButton';
import { SettingsMarketplaceAppConnectButton } from '@/settings/applications/components/SettingsMarketplaceAppConnectButton';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isNonEmptyString } from '@sniptt/guards';
import { useQuery } from '@apollo/client/react';
import { useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import {
  getSettingsPath,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { IconEyeOff, IconShoppingBag } from 'twenty-ui/icon';
import {
  ApplicationRegistrationSourceType,
  FindMarketplaceAppDetailDocument,
  FindOneApplicationByUniversalIdentifierDocument,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { SettingsApplicationDetailAbout } from '~/pages/settings/applications/components/SettingsApplicationDetailAbout';
import { SettingsApplicationLoadErrorBanner } from '@/settings/applications/components/SettingsApplicationLoadErrorBanner';
import { SettingsApplicationNotFound } from '~/pages/settings/applications/components/SettingsApplicationNotFound';
import { CUSTOM_APPLICATION_ILLUSTRATIONS } from '@/settings/applications/constants/CustomApplicationIllustrations';
import { SETTINGS_APPLICATIONS_TABS } from '@/settings/applications/constants/SettingsApplicationsTabs';
import { STANDARD_APPLICATION_ILLUSTRATIONS } from '@/settings/applications/constants/StandardApplicationIllustrations';
import { getApplicationLookupStatus } from '~/pages/settings/applications/utils/getApplicationLookupStatus';
import { isUuidFormat } from '~/pages/settings/applications/utils/isUuidFormat';
import { useLingui } from '@lingui/react/macro';

export const SettingsAvailableApplicationDetails = () => {
  const { t } = useLingui();
  const { availableApplicationId = '' } = useParams<{
    availableApplicationId: string;
  }>();

  const { navigateToInstalledApplication } =
    useNavigateToInstalledApplication();
  const handleInstallCompleted = useCallback(
    (installedApplication: { id: string }) => {
      void navigateToInstalledApplication(installedApplication.id);
    },
    [navigateToInstalledApplication],
  );
  const {
    requestInstall,
    install,
    isInstalling,
    installProgress,
    modalInstanceId,
  } = useInstallMarketplaceAppWithPermissionValidation({
    universalIdentifier: availableApplicationId,
    onCompleted: handleInstallCompleted,
  });
  const { copyMarketplaceAppLink } = useCopyMarketplaceAppLink();
  const { formatApplicationBillingPriceAmount } =
    useFormatApplicationBillingPriceAmount();

  const canInstallMarketplaceApps = useHasPermissionFlag(
    PermissionFlagType.APPLICATIONS,
  );

  const { data: applicationData } = useQuery(
    FindOneApplicationByUniversalIdentifierDocument,
    {
      variables: { universalIdentifier: availableApplicationId },
      skip: !isUuidFormat(availableApplicationId),
    },
  );

  const {
    data: detailData,
    error: detailError,
    loading: isDetailLoading,
    refetch: refetchDetail,
  } = useQuery(FindMarketplaceAppDetailDocument, {
    variables: { universalIdentifier: availableApplicationId },
    skip: !isUuidFormat(availableApplicationId),
  });

  const application = applicationData?.findOneApplication;

  const contentLink = useMarketplaceApplicationContentLink(
    isUuidFormat(availableApplicationId) ? availableApplicationId : undefined,
  );

  const detail = detailData?.findMarketplaceAppDetail;

  const detailLookupStatus = getApplicationLookupStatus({
    identifier: availableApplicationId,
    isLoading: isDetailLoading,
    error: detailError,
    result: detail,
  });
  const isNotFound = detailLookupStatus === 'not-found';
  const isUnavailable = detailLookupStatus === 'unavailable';

  const displayName = detail?.name ?? t`Application details`;

  const currentVersion = application?.version;
  const latestAvailableVersion = detail?.latestAvailableVersion;

  const isNpmApp = detail?.sourceType === ApplicationRegistrationSourceType.NPM;
  const sourcePackageUrl =
    isNpmApp && detail?.sourcePackage
      ? `https://www.npmjs.com/package/${detail.sourcePackage}`
      : undefined;

  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  // Read from the workspace state so built-in apps are known before the application query resolves
  const installedApplication = currentWorkspace?.installedApplications.find(
    (workspaceApplication) =>
      workspaceApplication.universalIdentifier === availableApplicationId,
  );

  const getBuiltInApplicationContent = () => {
    if (isTwentyStandardApplication(installedApplication)) {
      return {
        description: getStandardApplicationDescription(),
        readme: getStandardApplicationReadme(),
        illustrations: STANDARD_APPLICATION_ILLUSTRATIONS,
      };
    }

    if (isWorkspaceCustomApplication(installedApplication, currentWorkspace)) {
      return {
        description: getCustomApplicationDescription(),
        readme: getCustomApplicationReadme(),
        illustrations: CUSTOM_APPLICATION_ILLUSTRATIONS,
      };
    }

    return undefined;
  };

  const builtInApplicationContent = getBuiltInApplicationContent();

  const isUnlisted =
    isDefined(detail) &&
    !detail.isListed &&
    !isDefined(builtInApplicationContent);

  const defaultRole = getMarketplaceAppDefaultRoleManifest(detail);

  const renderContent = () => {
    if (isUnavailable) {
      return (
        <SettingsApplicationLoadErrorBanner
          onRetry={() => refetchDetail().catch(() => undefined)}
        />
      );
    }

    if (isNotFound) {
      return (
        <SettingsApplicationNotFound
          message={t`This application is not available on the marketplace. It may have been removed or the link is incorrect.`}
          linkTo={getSettingsPath(
            SettingsPath.Applications,
            undefined,
            undefined,
            SETTINGS_APPLICATIONS_TABS.TABS_IDS.MARKETPLACE,
          )}
          linkLabel={t`Browse the marketplace`}
          LinkIcon={IconShoppingBag}
        />
      );
    }

    if (!isDefined(detail)) {
      return <SettingsSectionSkeletonLoader />;
    }

    const pricingLines = buildApplicationPricingLines({
      billsCredits: detail.billsCredits,
      billingPrices: detail.billingPrices,
      planPriceInclusions: detail.planPriceInclusions ?? [],
      formatAmount: formatApplicationBillingPriceAmount,
    });

    return (
      <SettingsApplicationDetailAbout
        applicationId={application?.id}
        logoUrl={detail.logoUrl}
        displayName={displayName}
        description={
          builtInApplicationContent?.description ??
          detail.description ??
          undefined
        }
        aboutDescription={
          builtInApplicationContent?.readme ??
          detail.aboutDescription ??
          undefined
        }
        pricingDescription={
          isNonEmptyArray(pricingLines)
            ? pricingLines.join('\n')
            : (detail.pricingDescription ?? undefined)
        }
        isPaid={detail.billsCredits || isNonEmptyArray(detail.billingPrices)}
        screenshots={
          builtInApplicationContent?.illustrations ?? detail.galleryImages
        }
        author={detail.author ?? undefined}
        version={currentVersion ?? latestAvailableVersion ?? undefined}
        installCount={detail.installCount}
        category={detail.category ?? undefined}
        developerLinks={{
          websiteUrl: detail.websiteUrl ?? undefined,
          termsUrl: detail.termsUrl ?? undefined,
          emailSupport: detail.emailSupport ?? undefined,
          issueReportUrl: detail.issueReportUrl ?? undefined,
          sourcePackageUrl,
        }}
        contentLink={contentLink}
        onShare={() => copyMarketplaceAppLink(detail.universalIdentifier)}
      />
    );
  };

  const renderActionButton = () => {
    if (!isDefined(detail)) {
      return undefined;
    }

    if (isNonEmptyString(detail.connectUrl)) {
      return (
        <SettingsMarketplaceAppConnectButton connectUrl={detail.connectUrl} />
      );
    }

    return (
      <SettingsApplicationActionButton
        installedApplicationId={application?.id}
        canInstallMarketplaceApps={canInstallMarketplaceApps}
        onInstall={requestInstall}
        isInstalling={isInstalling}
        installProgress={installProgress}
      />
    );
  };

  return (
    <CurrentApplicationContext.Provider value={application?.id ?? null}>
      <SettingsPageLayout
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
        title={displayName}
        icon={
          isDefined(detail) ? (
            <AppChip
              applicationId={application?.id}
              logoUrl={detail.logoUrl}
              fallbackApplicationData={{
                name: displayName,
              }}
              size="md"
              chipOnly
            />
          ) : undefined
        }
        actionButton={renderActionButton()}
      >
        <SettingsPageContainer overflow="visible">
          {isUnlisted && (
            <InlineBanner
              status="warning"
              icon={<IconEyeOff aria-hidden="true" />}
            >{t`This application is not listed on the marketplace and has not been reviewed by Twenty. Use at your own risk.`}</InlineBanner>
          )}
          {renderContent()}
        </SettingsPageContainer>
      </SettingsPageLayout>
      <SettingsApplicationInstallPermissionValidationModal
        modalInstanceId={modalInstanceId}
        appDisplayName={displayName}
        appLogoUrl={detail?.logoUrl ?? undefined}
        defaultRole={defaultRole}
        appObjects={detail?.objects ?? undefined}
        requestedCapabilities={detail?.requestedCapabilities}
        requestedIframeMediaPermissions={
          detail?.requestedIframeMediaPermissions
        }
        billsCredits={detail?.billsCredits}
        billingPrices={detail?.billingPrices}
        planPriceInclusions={detail?.planPriceInclusions}
        isListed={detail?.isListed}
        onAuthorize={install}
        isInstalling={isInstalling}
      />
    </CurrentApplicationContext.Provider>
  );
};
