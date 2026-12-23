import { SETTINGS_BILLING_CALL_RECORDER_COMPARISON_ROW } from '@/settings/billing/constants/SettingsBillingCallRecorderComparisonRow';
import { SETTINGS_BILLING_PLAN_COMPARISON_ROWS } from '@/settings/billing/constants/SettingsBillingPlanComparisonRows';
import {
  type SettingsBillingPlanComparisonApplicationRow,
  type SettingsBillingPlanComparisonRow,
} from '@/settings/billing/types/SettingsBillingPlanComparison';
import { isBillingPlanComparisonRowDisplayed } from '@/settings/billing/utils/isBillingPlanComparisonRowDisplayed';
import { msg } from '@lingui/core/macro';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { type BillingPlanKey } from '~/generated-metadata/graphql';

export const buildBillingPlanComparisonRows = ({
  applicationRows,
  displayedPlanKeys,
}: {
  applicationRows: SettingsBillingPlanComparisonApplicationRow[];
  displayedPlanKeys: BillingPlanKey[];
}): SettingsBillingPlanComparisonRow[] => {
  const applicationSectionRows: SettingsBillingPlanComparisonRow[] = [
    ...(isBillingPlanComparisonRowDisplayed({
      displayedPlanKeys,
      row: SETTINGS_BILLING_CALL_RECORDER_COMPARISON_ROW,
    })
      ? [SETTINGS_BILLING_CALL_RECORDER_COMPARISON_ROW]
      : []),
    ...applicationRows,
  ];

  return SETTINGS_BILLING_PLAN_COMPARISON_ROWS.flatMap(
    (row): SettingsBillingPlanComparisonRow[] => {
      if (row.type !== 'applications') {
        return [row];
      }

      return isNonEmptyArray(applicationSectionRows)
        ? [{ title: msg`Apps`, type: 'category' }, ...applicationSectionRows]
        : [];
    },
  );
};
