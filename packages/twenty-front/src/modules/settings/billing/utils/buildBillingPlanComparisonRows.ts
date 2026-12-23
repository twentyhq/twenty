import { SETTINGS_BILLING_CALL_RECORDER_COMPARISON_ROW } from '@/settings/billing/constants/SettingsBillingCallRecorderComparisonRow';
import { SETTINGS_BILLING_LINKED_IN_MESSAGING_COMPARISON_ROW } from '@/settings/billing/constants/SettingsBillingLinkedInMessagingComparisonRow';
import { SETTINGS_BILLING_PLAN_COMPARISON_ROWS } from '@/settings/billing/constants/SettingsBillingPlanComparisonRows';
import {
  type SettingsBillingPlanComparisonApplicationRow,
  type SettingsBillingPlanComparisonRow,
} from '@/settings/billing/types/SettingsBillingPlanComparison';
import { isBillingPlanComparisonRowDisplayed } from '@/settings/billing/utils/isBillingPlanComparisonRowDisplayed';
import { msg } from '@lingui/core/macro';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { type BillingPlanKey } from '~/generated-metadata/graphql';

// Without application rows, the applications stay in their fixed rows of the plan essentials
export const buildBillingPlanComparisonRows = ({
  applicationRows,
  displayedPlanKeys,
}: {
  applicationRows: SettingsBillingPlanComparisonApplicationRow[] | undefined;
  displayedPlanKeys: BillingPlanKey[];
}): SettingsBillingPlanComparisonRow[] => {
  if (!isDefined(applicationRows)) {
    return SETTINGS_BILLING_PLAN_COMPARISON_ROWS.filter(
      (row) => row.type !== 'applications',
    );
  }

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
      if (
        row === SETTINGS_BILLING_CALL_RECORDER_COMPARISON_ROW ||
        row === SETTINGS_BILLING_LINKED_IN_MESSAGING_COMPARISON_ROW
      ) {
        return [];
      }

      if (row.type !== 'applications') {
        return [row];
      }

      return isNonEmptyArray(applicationSectionRows)
        ? [{ title: msg`Apps`, type: 'category' }, ...applicationSectionRows]
        : [];
    },
  );
};
