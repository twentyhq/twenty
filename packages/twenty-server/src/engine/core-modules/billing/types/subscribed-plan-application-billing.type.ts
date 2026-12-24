/* @license Enterprise */

import { type BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';

export type SubscribedPlanApplicationBilling = {
  planKey: BillingPlanKey;
  metadata: Record<string, string>;
};
