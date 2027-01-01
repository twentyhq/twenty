import {
  BillingPlanKey,
  SubscriptionInterval,
} from '~/generated-metadata/graphql';

import { type SettingsBillingPlanPrices } from '@/settings/billing/types/SettingsBillingPlanComparison';

export const SETTINGS_BILLING_PLAN_PRICE_FALLBACKS = {
  [BillingPlanKey.PRO]: {
    [SubscriptionInterval.Month]: 12,
    [SubscriptionInterval.Year]: 9,
  },
  [BillingPlanKey.ENTERPRISE]: {
    [SubscriptionInterval.Month]: 25,
    [SubscriptionInterval.Year]: 19,
  },
  [BillingPlanKey.PRO_V2]: {
    [SubscriptionInterval.Month]: 12,
    [SubscriptionInterval.Year]: 9,
  },
  [BillingPlanKey.ORGANIZATION_V2]: {
    [SubscriptionInterval.Month]: 52,
    [SubscriptionInterval.Year]: 39,
  },
  [BillingPlanKey.ORGANIZATION_V3]: {
    [SubscriptionInterval.Month]: 25,
    [SubscriptionInterval.Year]: 19,
  },
  [BillingPlanKey.ENTERPRISE_V2]: {
    [SubscriptionInterval.Month]: 52,
    [SubscriptionInterval.Year]: 39,
  },
} satisfies SettingsBillingPlanPrices;
