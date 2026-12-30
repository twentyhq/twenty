import {
  type BillingPlanKey,
  type BillingProductKey,
  type BillingSeatType,
} from '~/generated-metadata/graphql';

import { findBaseProductSubscriptionItem } from '@/settings/billing/utils/findBaseProductSubscriptionItem';

type SubscriptionWithPlan = {
  billingSubscriptionItems?:
    | {
        billingProduct: {
          metadata: {
            productKey: BillingProductKey;
            seatType?: BillingSeatType | null;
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
  findBaseProductSubscriptionItem(billingSubscription?.billingSubscriptionItems)
    ?.billingProduct.metadata.planKey ?? undefined;
