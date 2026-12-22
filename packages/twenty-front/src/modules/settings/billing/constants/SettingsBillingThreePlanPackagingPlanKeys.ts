import { BillingPlanKey } from '~/generated-metadata/graphql';

// TODO: remove with displayedWithPlanKeys once the three plans are on sale,
// until then the rows about them stay hidden
export const SETTINGS_BILLING_THREE_PLAN_PACKAGING_PLAN_KEYS = [
  BillingPlanKey.ORGANIZATION_V3,
  BillingPlanKey.ENTERPRISE_V2,
];
