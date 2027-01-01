import { BillingPlanKey } from '~/generated-metadata/graphql';

// TODO(@etiennejouan): hides the new plans' rows until they are on sale, remove after
export const SETTINGS_BILLING_THREE_PLAN_PACKAGING_PLAN_KEYS = [
  BillingPlanKey.ORGANIZATION_V3,
  BillingPlanKey.ENTERPRISE_V2,
];
