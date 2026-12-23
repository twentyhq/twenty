import { billingState } from '@/client-config/states/billingState';
import { getBillingEntitlementPlanKey } from '@/settings/billing/utils/getBillingEntitlementPlanKey';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type BillingEntitlementKey } from '~/generated-metadata/graphql';

export const useBillingEntitlementPlanKey = (
  entitlementKey?: BillingEntitlementKey,
) => {
  const billing = useAtomStateValue(billingState);

  return getBillingEntitlementPlanKey({
    entitlementKey,
    sellablePlanKeys: billing?.sellablePlanKeys ?? [],
  });
};
