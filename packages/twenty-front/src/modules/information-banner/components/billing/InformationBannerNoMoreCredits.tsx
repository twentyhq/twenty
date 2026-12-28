import { InformationBanner } from '@/information-banner/components/InformationBanner';
import { informationBannerIsOpenComponentState } from '@/information-banner/states/informationBannerIsOpenComponentState';
import { useCreditUpgradeDialog } from '@/settings/billing/hooks/useCreditUpgradeDialog';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

const COMPONENT_INSTANCE_ID = 'information-banner-no-more-credits';

const INFORMATION_BANNER_UPGRADE_CREDIT_PLAN_MODAL_ID =
  'information-banner-upgrade-credit-plan-modal';

export const InformationBannerNoMoreCredits = () => {
  const { t } = useLingui();

  const hasPermissionToUpdateCreditPlan = useHasPermissionFlag(
    PermissionFlagType.BILLING,
  );

  const navigateSettings = useNavigateSettings();

  const setInformationBannerIsOpen = useSetAtomComponentState(
    informationBannerIsOpenComponentState,
    COMPONENT_INSTANCE_ID,
  );

  const {
    canUpgradeCreditPlan,
    openCreditUpgradeDialog,
    isUpgrading,
    creditUpgradeDialog,
  } = useCreditUpgradeDialog({
    dialogId: INFORMATION_BANNER_UPGRADE_CREDIT_PLAN_MODAL_ID,
  });

  const canUpgradeInline =
    hasPermissionToUpdateCreditPlan && canUpgradeCreditPlan;

  const buttonOnClick = !hasPermissionToUpdateCreditPlan
    ? undefined
    : canUpgradeInline
      ? openCreditUpgradeDialog
      : () => navigateSettings(SettingsPath.Billing);

  return (
    <>
      <InformationBanner
        componentInstanceId={COMPONENT_INSTANCE_ID}
        status="error"
        variant="soft"
        message={
          hasPermissionToUpdateCreditPlan
            ? t`Credit limit reached. Update your credit plan to keep workflows, AI, and apps running.`
            : t`Credit limit reached. Contact your admin to resume workflows, AI, and apps.`
        }
        buttonTitle={
          hasPermissionToUpdateCreditPlan ? t`Update plan` : undefined
        }
        buttonOnClick={buttonOnClick}
        isButtonDisabled={isUpgrading}
        onClose={() => setInformationBannerIsOpen(false)}
      />
      {canUpgradeInline && creditUpgradeDialog}
    </>
  );
};
