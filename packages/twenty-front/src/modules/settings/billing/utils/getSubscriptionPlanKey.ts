import {
  type BillingPlanKey,
  type BillingProductKey,
} from '~/generated-metadata/graphql';

import { findFullSeatSubscriptionItem } from '@/settings/billing/utils/findFullSeatSubscriptionItem';

type SubscriptionWithPlan = {
  billingSubscriptionItems?:
    | {
        billingProduct: {
          metadata: {
            productKey: BillingProductKey;
            planKey?: BillingPlanKey | null;
          };
        };
      }[]
    | null;
};

// Not subscription.metadata.plan: scheduled plan switches never update it.
export const getSubscriptionPlanKey = (
  billingSubscription: SubscriptionWithPlan | null | undefined,
): BillingPlanKey | undefined =>
  findFullSeatSubscriptionItem(billingSubscription?.billingSubscriptionItems)
    ?.billingProduct.metadata.planKey ?? undefined;
