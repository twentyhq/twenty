import { BillingPlanKey } from '~/generated-metadata/graphql';

// Rows about what starts with the three-plan packaging stay hidden
// until one of its plans is a column
export const SETTINGS_BILLING_THREE_PLAN_PACKAGING_PLAN_KEYS = [
  BillingPlanKey.ORGANIZATION_V3,
  BillingPlanKey.ENTERPRISE_V2,
];
