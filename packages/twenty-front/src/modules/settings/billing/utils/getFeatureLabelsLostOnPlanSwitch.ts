import { SETTINGS_BILLING_PLAN_COMPARISON_ROWS } from '@/settings/billing/constants/SettingsBillingPlanComparisonRows';
import { isBillingPlanComparisonRowDisplayed } from '@/settings/billing/utils/isBillingPlanComparisonRowDisplayed';
import { type BillingPlanKey } from '~/generated-metadata/graphql';

export const getFeatureLabelsLostOnPlanSwitch = ({
  currentPlanKey,
  displayedPlanKeys,
  targetPlanKey,
}: {
  currentPlanKey: BillingPlanKey;
  displayedPlanKeys: BillingPlanKey[];
  targetPlanKey: BillingPlanKey;
}) =>
  SETTINGS_BILLING_PLAN_COMPARISON_ROWS.filter((row) => row.type === 'feature')
    .filter(
      (row) =>
        isBillingPlanComparisonRowDisplayed({ displayedPlanKeys, row }) &&
        row.plans[currentPlanKey].kind !== 'excluded' &&
        row.plans[targetPlanKey].kind === 'excluded',
    )
    .map(({ featureLabel }) => featureLabel);
