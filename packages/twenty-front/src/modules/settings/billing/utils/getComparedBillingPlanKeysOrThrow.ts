import { doNotTranslate } from 'twenty-shared/i18n';
import {
  type BillingPlan,
  type BillingPlanKey,
} from '~/generated-metadata/graphql';

const MIN_COMPARED_PLAN_COUNT = 2;
const MAX_COMPARED_PLAN_COUNT = 3;

export const getComparedBillingPlanKeysOrThrow = (
  plans: Pick<BillingPlan, 'isSellable' | 'planKey'>[],
): BillingPlanKey[] => {
  const sellablePlanKeys = plans
    .filter((plan) => plan.isSellable)
    .map((plan) => plan.planKey);

  if (
    sellablePlanKeys.length < MIN_COMPARED_PLAN_COUNT ||
    sellablePlanKeys.length > MAX_COMPARED_PLAN_COUNT
  ) {
    throw new Error(
      doNotTranslate('The plan comparison expects two or three plans on sale'),
    );
  }

  return sellablePlanKeys;
};
