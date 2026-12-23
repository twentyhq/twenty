/* @license Enterprise */

import { type BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';

// Turning USAGE_LIMIT on must reset the usage counters first, which only the Stripe sync does
export type GrantableBillingEntitlementKey = Exclude<
  BillingEntitlementKey,
  BillingEntitlementKey.USAGE_LIMIT
>;
