import { useLingui } from '@lingui/react/macro';

import { BILLING_PLAN_LABELS } from '@/settings/billing/constants/BillingPlanLabels';
import { useBillingEntitlementPlanKey } from '@/settings/billing/hooks/useBillingEntitlementPlanKey';
import { type BillingEntitlementKey } from '~/generated-metadata/graphql';

export const useBillingEntitlementPlanLabel = (
  entitlementKey?: BillingEntitlementKey,
) => {
  const { t } = useLingui();
  const planKey = useBillingEntitlementPlanKey(entitlementKey);

  return t(BILLING_PLAN_LABELS[planKey]);
};
