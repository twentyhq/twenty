import { type SettingsBillingPlanComparisonFeatureRow } from '@/settings/billing/types/SettingsBillingPlanComparison';
import { isDefined } from 'twenty-shared/utils';
import { type BillingPlanKey } from '~/generated-metadata/graphql';

export const isBillingPlanComparisonRowDisplayed = ({
  displayedPlanKeys,
  row,
}: {
  displayedPlanKeys: BillingPlanKey[];
  row: SettingsBillingPlanComparisonFeatureRow;
}) =>
  !isDefined(row.displayedWithPlanKeys) ||
  row.displayedWithPlanKeys.some((planKey) =>
    displayedPlanKeys.includes(planKey),
  );
