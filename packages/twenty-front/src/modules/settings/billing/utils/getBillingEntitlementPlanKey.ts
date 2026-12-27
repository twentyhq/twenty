import { isDefined } from 'twenty-shared/utils';

import { ENTERPRISE_PLAN_BILLING_ENTITLEMENT_KEYS } from '@/settings/billing/constants/EnterprisePlanBillingEntitlementKeys';
import { SETTINGS_BILLING_THREE_PLAN_PACKAGING_PLAN_KEYS } from '@/settings/billing/constants/SettingsBillingThreePlanPackagingPlanKeys';
import {
  type BillingEntitlementKey,
  BillingPlanKey,
} from '~/generated-metadata/graphql';

export const getBillingEntitlementPlanKey = ({
  entitlementKey,
  sellablePlanKeys,
}: {
  entitlementKey?: BillingEntitlementKey;
  sellablePlanKeys: BillingPlanKey[];
}) => {
  const isThreePlanPackagingOnSale = sellablePlanKeys.some((planKey) =>
    SETTINGS_BILLING_THREE_PLAN_PACKAGING_PLAN_KEYS.includes(planKey),
  );
  const isEnterprisePlanRequired =
    isThreePlanPackagingOnSale &&
    isDefined(entitlementKey) &&
    ENTERPRISE_PLAN_BILLING_ENTITLEMENT_KEYS.includes(entitlementKey);

  // Organization holds every entitlement on self-host and under the two-plan packaging
  return isEnterprisePlanRequired
    ? BillingPlanKey.ENTERPRISE_V2
    : BillingPlanKey.ORGANIZATION_V3;
};
