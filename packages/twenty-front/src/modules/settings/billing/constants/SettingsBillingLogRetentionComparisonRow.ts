import { msg } from '@lingui/core/macro';

import { type SettingsBillingPlanComparisonFeatureRow } from '@/settings/billing/types/SettingsBillingPlanComparison';
import { BillingPlanKey } from '~/generated-metadata/graphql';

export const SETTINGS_BILLING_LOG_RETENTION_COMPARISON_ROW = {
  featureLabel: msg`Log retention`,
  plans: {
    [BillingPlanKey.ENTERPRISE]: {
      kind: 'text',
      text: msg`Custom, up to 3 years`,
    },
    [BillingPlanKey.ENTERPRISE_V2]: {
      kind: 'text',
      text: msg`Custom, up to 3 years`,
    },
    [BillingPlanKey.ORGANIZATION_V2]: {
      kind: 'text',
      text: msg`Custom, up to 3 years`,
    },
    [BillingPlanKey.ORGANIZATION_V3]: { kind: 'text', text: msg`2 hours` },
    [BillingPlanKey.PRO]: { kind: 'text', text: msg`2 hours` },
    [BillingPlanKey.PRO_V2]: { kind: 'text', text: msg`2 hours` },
  },
  type: 'feature',
} as const satisfies SettingsBillingPlanComparisonFeatureRow;
