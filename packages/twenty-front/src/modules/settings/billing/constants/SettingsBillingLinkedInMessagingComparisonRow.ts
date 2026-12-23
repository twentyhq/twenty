import { msg } from '@lingui/core/macro';

import { SETTINGS_BILLING_THREE_PLAN_PACKAGING_PLAN_KEYS } from '@/settings/billing/constants/SettingsBillingThreePlanPackagingPlanKeys';
import { type SettingsBillingPlanComparisonFeatureRow } from '@/settings/billing/types/SettingsBillingPlanComparison';
import { BillingPlanKey } from '~/generated-metadata/graphql';

export const SETTINGS_BILLING_LINKED_IN_MESSAGING_COMPARISON_ROW: SettingsBillingPlanComparisonFeatureRow =
  {
    displayedWithPlanKeys: SETTINGS_BILLING_THREE_PLAN_PACKAGING_PLAN_KEYS,
    featureLabel: msg`LinkedIn messaging`,
    plans: {
      [BillingPlanKey.ENTERPRISE]: {
        kind: 'text',
        text: msg`$7/account/month`,
      },
      [BillingPlanKey.ENTERPRISE_V2]: {
        kind: 'text',
        text: msg`1 free account/user`,
      },
      [BillingPlanKey.ORGANIZATION_V2]: {
        kind: 'text',
        text: msg`1 free account/user`,
      },
      [BillingPlanKey.ORGANIZATION_V3]: {
        kind: 'text',
        text: msg`1 free account/user`,
      },
      [BillingPlanKey.PRO]: { kind: 'text', text: msg`$7/account/month` },
      [BillingPlanKey.PRO_V2]: { kind: 'text', text: msg`$7/account/month` },
    },
    type: 'feature',
  };
