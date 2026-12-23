import { type BillingPlanKey } from '~/generated-metadata/graphql';

export const getDisplayedBillingPlanKeys = ({
  comparedPlanKeys,
  currentPlanKey,
}: {
  comparedPlanKeys: BillingPlanKey[];
  currentPlanKey: BillingPlanKey;
}): BillingPlanKey[] =>
  comparedPlanKeys.includes(currentPlanKey)
    ? comparedPlanKeys
    : [currentPlanKey, ...comparedPlanKeys];
