import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isImpersonatingState } from '@/auth/states/isImpersonatingState';
import { billingHasPaymentMethodSelector } from '@/settings/billing/states/billingHasPaymentMethodSelector';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCanBuyCreditOneTimeTopUp = () => {
  const hasBillingPermission = useHasPermissionFlag(PermissionFlagType.BILLING);
  const isImpersonating = useAtomStateValue(isImpersonatingState);
  const billingHasPaymentMethod = useAtomStateValue(
    billingHasPaymentMethodSelector,
  );
  const currentBillingSubscription = useAtomStateValue(
    currentWorkspaceState,
  )?.currentBillingSubscription;

  return (
    hasBillingPermission &&
    !isImpersonating &&
    (currentBillingSubscription?.isCreditOneTimeTopUpAllowed ?? false) &&
    billingHasPaymentMethod !== false
  );
};
