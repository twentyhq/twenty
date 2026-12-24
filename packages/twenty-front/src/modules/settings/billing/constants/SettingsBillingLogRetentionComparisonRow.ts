import { msg } from '@lingui/core/macro';

import { SETTINGS_BILLING_SHORT_LOG_RETENTION_TEXT } from '@/settings/billing/constants/SettingsBillingShortLogRetentionText';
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
    [BillingPlanKey.ORGANIZATION_V3]: {
      kind: 'text',
      text: SETTINGS_BILLING_SHORT_LOG_RETENTION_TEXT,
    },
    [BillingPlanKey.PRO]: {
      kind: 'text',
      text: SETTINGS_BILLING_SHORT_LOG_RETENTION_TEXT,
    },
    [BillingPlanKey.PRO_V2]: {
      kind: 'text',
      text: SETTINGS_BILLING_SHORT_LOG_RETENTION_TEXT,
    },
  },
  type: 'feature',
} as const satisfies SettingsBillingPlanComparisonFeatureRow;
