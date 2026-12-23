/* @license Enterprise */

import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { type GrantableBillingEntitlementKey } from 'src/engine/core-modules/billing/types/grantable-billing-entitlement-key.type';

export const isGrantableBillingEntitlementKey = (
  value: string,
): value is GrantableBillingEntitlementKey =>
  Object.values<string>(BillingEntitlementKey).includes(value) &&
  value !== BillingEntitlementKey.USAGE_LIMIT;
