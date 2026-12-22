import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { billingState } from '@/client-config/states/billingState';
import { BILLING_PLAN_LABELS } from '@/settings/billing/constants/BillingPlanLabels';
import { ENTERPRISE_PLAN_BILLING_ENTITLEMENT_KEYS } from '@/settings/billing/constants/EnterprisePlanBillingEntitlementKeys';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import {
  type BillingEntitlementKey,
  BillingPlanKey,
} from '~/generated-metadata/graphql';

export const useBillingEntitlementPlanLabel = (
  entitlementKey?: BillingEntitlementKey,
) => {
  const { t } = useLingui();
  const billing = useAtomStateValue(billingState);

  const sellablePlanKeys = billing?.sellablePlanKeys ?? [];
  const isEnterprisePlanOnSale =
    billing?.isBillingEnabled === true &&
    sellablePlanKeys.includes(BillingPlanKey.ENTERPRISE_V2);
  const isEnterprisePlanRequired =
    isEnterprisePlanOnSale &&
    isDefined(entitlementKey) &&
    ENTERPRISE_PLAN_BILLING_ENTITLEMENT_KEYS.includes(entitlementKey);

  // Organization holds every entitlement on self-host and while Enterprise is off sale
  return t(
    BILLING_PLAN_LABELS[
      isEnterprisePlanRequired
        ? BillingPlanKey.ENTERPRISE_V2
        : BillingPlanKey.ORGANIZATION_V3
    ],
  );
};
