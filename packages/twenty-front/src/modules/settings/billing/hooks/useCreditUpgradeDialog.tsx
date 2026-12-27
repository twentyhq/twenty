import { useCreditUpgradeAction } from '@/settings/billing/hooks/useCreditUpgradeAction';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

export const useCreditUpgradeDialog = ({ dialogId }: { dialogId: string }) => {
  const { t } = useLingui();
  const { openDialog } = useDialog();

  const {
    nextPrice,
    nextResourceCreditsAmount,
    nextResourceCreditPrice,
    nextTierInterval,
    upgradeCreditPlan,
    isUpgrading,
  } = useCreditUpgradeAction();

  const creditUpgradeDialog = (
    <ConfirmationDialog
      dialogId={dialogId}
      title={t`Get more credits`}
      subtitle={t`Upgrade to ${nextResourceCreditsAmount ?? ''} credits for $${nextResourceCreditPrice ?? ''}/${nextTierInterval ?? ''}.`}
      onConfirmClick={upgradeCreditPlan}
      confirmButtonText={t`Upgrade`}
      confirmButtonColor="accent"
      loading={isUpgrading}
    />
  );

  return {
    canUpgradeCreditPlan: isDefined(nextPrice),
    openCreditUpgradeDialog: () => openDialog(dialogId),
    isUpgrading,
    creditUpgradeDialog,
  };
};
