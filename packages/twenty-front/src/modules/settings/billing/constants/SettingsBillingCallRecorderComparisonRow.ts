import { msg } from '@lingui/core/macro';

import { SETTINGS_BILLING_THREE_PLAN_PACKAGING_PLAN_KEYS } from '@/settings/billing/constants/SettingsBillingThreePlanPackagingPlanKeys';
import { type SettingsBillingPlanComparisonFeatureRow } from '@/settings/billing/types/SettingsBillingPlanComparison';
import { BillingPlanKey } from '~/generated-metadata/graphql';

// The free hours per plan are set in the Call Recorder code, not on the Stripe plan products
export const SETTINGS_BILLING_CALL_RECORDER_COMPARISON_ROW: SettingsBillingPlanComparisonFeatureRow =
  {
    displayedWithPlanKeys: SETTINGS_BILLING_THREE_PLAN_PACKAGING_PLAN_KEYS,
    featureLabel: msg`Call Recorder`,
    plans: {
      [BillingPlanKey.ENTERPRISE]: { kind: 'text', text: msg`No free hours` },
      [BillingPlanKey.ENTERPRISE_V2]: {
        detail: msg`Shared by the workspace`,
        kind: 'text',
        text: msg`20 free hours/user/month`,
      },
      [BillingPlanKey.ORGANIZATION_V2]: {
        detail: msg`Shared by the workspace`,
        kind: 'text',
        text: msg`20 free hours/user/month`,
      },
      [BillingPlanKey.ORGANIZATION_V3]: {
        detail: msg`Shared by the workspace`,
        kind: 'text',
        text: msg`10 free hours/user/month`,
      },
      [BillingPlanKey.PRO]: { kind: 'text', text: msg`No free hours` },
      [BillingPlanKey.PRO_V2]: { kind: 'text', text: msg`No free hours` },
    },
    type: 'feature',
  };
