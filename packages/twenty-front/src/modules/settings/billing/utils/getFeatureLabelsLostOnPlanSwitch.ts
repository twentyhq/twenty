import { SETTINGS_BILLING_PLAN_COMPARISON_ROWS } from '@/settings/billing/constants/SettingsBillingPlanComparisonRows';
import { type BillingPlanKey } from '~/generated-metadata/graphql';

export const getFeatureLabelsLostOnPlanSwitch = ({
  currentPlanKey,
  targetPlanKey,
}: {
  currentPlanKey: BillingPlanKey;
  targetPlanKey: BillingPlanKey;
}) =>
  SETTINGS_BILLING_PLAN_COMPARISON_ROWS.filter((row) => row.type === 'feature')
    .filter(
      ({ plans }) =>
        plans[currentPlanKey].kind !== 'excluded' &&
        plans[targetPlanKey].kind === 'excluded',
    )
    .map(({ featureLabel }) => featureLabel);
