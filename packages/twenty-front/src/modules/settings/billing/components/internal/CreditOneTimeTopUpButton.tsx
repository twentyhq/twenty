import { CreditOneTimeTopUpModal } from '@/settings/billing/components/internal/CreditOneTimeTopUpModal';
import { BILLING_MODAL_IDS } from '@/settings/billing/constants/BillingModalIds';
import { usePurchaseCreditOneTimeTopUp } from '@/settings/billing/hooks/usePurchaseCreditOneTimeTopUp';
import { type CreditOneTimeTopUpPaymentAction } from '@/settings/billing/types/CreditOneTimeTopUpPaymentAction';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { CREDIT_ONE_TIME_TOP_UP_CREDIT_AMOUNT_RANGE } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { IconCirclePlus } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const CreditOneTimeTopUpButton = () => {
  const { t } = useLingui();
  const { openDialog, closeDialog } = useDialog();

  const [creditAmount, setCreditAmount] = useState<number | null>(
    CREDIT_ONE_TIME_TOP_UP_CREDIT_AMOUNT_RANGE.minimum,
  );
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [paymentAction, setPaymentAction] =
    useState<CreditOneTimeTopUpPaymentAction | null>(null);

  const { purchaseCreditOneTimeTopUp, openCreditOneTimeTopUpPaymentPage } =
    usePurchaseCreditOneTimeTopUp({
      dialogId: BILLING_MODAL_IDS.creditOneTimeTopUp,
    });

  const handleOpen = () => {
    setPaymentAction(null);
    openDialog(BILLING_MODAL_IDS.creditOneTimeTopUp);
  };

  const handlePurchase = async () => {
    if (!isDefined(creditAmount)) {
      return;
    }

    setIsPurchasing(true);

    const nextPaymentAction = await purchaseCreditOneTimeTopUp(creditAmount);

    setIsPurchasing(false);
    setPaymentAction(nextPaymentAction ?? null);
  };

  const handleOpenPaymentPage = () => {
    if (isDefined(paymentAction)) {
      openCreditOneTimeTopUpPaymentPage(paymentAction);
    }
  };

  return (
    <>
      <Button
        startIcon={<IconCirclePlus />}
        size="sm"
        variant="outline"
        onClick={handleOpen}
      >{t`Buy one-time credits`}</Button>
      <CreditOneTimeTopUpModal
        creditAmount={creditAmount}
        isPaymentActionRequired={isDefined(paymentAction)}
        isPurchasing={isPurchasing}
        onCancel={() => closeDialog(BILLING_MODAL_IDS.creditOneTimeTopUp)}
        onCreditAmountChange={setCreditAmount}
        onOpenPaymentPage={handleOpenPaymentPage}
        onPurchase={handlePurchase}
      />
    </>
  );
};
