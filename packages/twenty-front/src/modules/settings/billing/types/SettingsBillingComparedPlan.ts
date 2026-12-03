import { type SettingsBillingPlanAction } from '@/settings/billing/types/SettingsBillingPlanAction';
import { type SettingsBillingComparedPlanKey } from '@/settings/billing/types/SettingsBillingPlanComparison';

export type SettingsBillingComparedPlan = {
  action: SettingsBillingPlanAction;
  isLegacy?: boolean;
  planKey: SettingsBillingComparedPlanKey;
};
