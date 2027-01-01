import {
  type BillingPlan,
  type BillingPlanKey,
} from '~/generated-metadata/graphql';

export const getSellableBillingPlanKeys = (
  plans: Pick<BillingPlan, 'isSellable' | 'planKey'>[],
): BillingPlanKey[] =>
  plans.filter((plan) => plan.isSellable).map((plan) => plan.planKey);
