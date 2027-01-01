import { AddCreditCardModal } from '@/settings/billing/components/AddCreditCardModal';
import { StartSubscriptionConfirmationModal } from '@/settings/billing/components/StartSubscriptionConfirmationModal';
import { useEndSubscriptionTrialPeriod } from '@/settings/billing/hooks/useEndSubscriptionTrialPeriod';
import { billingHasPaymentMethodSelector } from '@/settings/billing/states/billingHasPaymentMethodSelector';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';

export const useEndTrialPeriodModal = ({
  modalInstanceId,
  startSubscriptionButtonTitle,
  finalRedirectPath,
  onSubscriptionStartedAfterPaymentMethodAdded,
}: {
  modalInstanceId: string;
  startSubscriptionButtonTitle: string;
  finalRedirectPath?: string;
  onSubscriptionStartedAfterPaymentMethodAdded?: () => void;
}) => {
  const { t } = useLingui();
  const { openDialog } = useDialog();
  const { endTrialPeriod, isLoading } = useEndSubscriptionTrialPeriod();

  const billingHasPaymentMethod = useAtomStateValue(
    billingHasPaymentMethodSelector,
  );

  const endTrialPeriodModal =
    billingHasPaymentMethod === false ? (
      <AddCreditCardModal
        modalInstanceId={modalInstanceId}
        finalRedirectPath={finalRedirectPath}
        onPaymentMethodAdded={async () => {
          const { success } = await endTrialPeriod({
            skipPaymentMethodRedirect: true,
          });

          if (success) {
            onSubscriptionStartedAfterPaymentMethodAdded?.();
          }
        }}
      />
    ) : (
      <StartSubscriptionConfirmationModal
        modalInstanceId={modalInstanceId}
        hasPaymentMethod={billingHasPaymentMethod}
        onConfirmClick={async () => {
          await endTrialPeriod({ finalRedirectPath });
        }}
        loading={isLoading}
      />
    );

  return {
    endTrialPeriodButtonTitle:
      billingHasPaymentMethod === false
        ? t`Add Credit Card`
        : startSubscriptionButtonTitle,
    openEndTrialPeriodModal: () => openDialog(modalInstanceId),
    isEndTrialPeriodLoading: isLoading,
    endTrialPeriodModal,
  };
};
