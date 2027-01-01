import { InformationBanner } from '@/information-banner/components/InformationBanner';
import { useEndTrialPeriodModal } from '@/settings/billing/hooks/useEndTrialPeriodModal';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useLingui } from '@lingui/react/macro';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const INFORMATION_BANNER_END_TRIAL_PERIOD_MODAL_ID =
  'information-banner-end-trial-period-modal';

export const InformationBannerEndTrialPeriod = () => {
  const { t } = useLingui();

  const hasPermissionToEndTrialPeriod = useHasPermissionFlag(
    PermissionFlagType.BILLING,
  );

  const {
    endTrialPeriodButtonTitle,
    openEndTrialPeriodModal,
    isEndTrialPeriodLoading,
    endTrialPeriodModal,
  } = useEndTrialPeriodModal({
    modalInstanceId: INFORMATION_BANNER_END_TRIAL_PERIOD_MODAL_ID,
    startSubscriptionButtonTitle: t`End Trial Period`,
  });

  return (
    <>
      <InformationBanner
        componentInstanceId="information-banner-end-trial-period"
        status="error"
        variant="soft"
        message={
          hasPermissionToEndTrialPeriod
            ? t`End trial period to continue using Workflow or AI features.`
            : t`Contact your admin to continue using Workflow or AI features.`
        }
        buttonTitle={
          hasPermissionToEndTrialPeriod ? endTrialPeriodButtonTitle : undefined
        }
        buttonOnClick={openEndTrialPeriodModal}
        isButtonDisabled={isEndTrialPeriodLoading}
      />
      {hasPermissionToEndTrialPeriod && endTrialPeriodModal}
    </>
  );
};
