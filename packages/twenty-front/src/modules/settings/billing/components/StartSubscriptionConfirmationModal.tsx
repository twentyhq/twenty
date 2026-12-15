import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

type StartSubscriptionConfirmationModalProps = {
  modalInstanceId: string;
  hasPaymentMethod: boolean | null | undefined;
  onConfirmClick: () => Promise<void>;
  loading: boolean;
};

export const StartSubscriptionConfirmationModal = ({
  modalInstanceId,
  hasPaymentMethod,
  onConfirmClick,
  loading,
}: StartSubscriptionConfirmationModalProps) => {
  const { t } = useLingui();
  const needsCreditCard = isDefined(hasPaymentMethod) && !hasPaymentMethod;

  return (
    <ConfirmationDialog
      dialogId={modalInstanceId}
      title={
        needsCreditCard ? t`Add your credit card` : t`Start Your Subscription`
      }
      subtitle={
        needsCreditCard
          ? t`You will be redirected to add your credit card. Once added, your subscription will start automatically.`
          : t`We will activate your paid plan. Do you want to proceed?`
      }
      onConfirmClick={onConfirmClick}
      confirmButtonText={needsCreditCard ? t`Add credit card` : t`Confirm`}
      confirmButtonColor="accent"
      loading={loading}
    />
  );
};
