import { type ApplicationFreeUsagePeriod } from 'twenty-shared/application';

import { type AnchoredPeriodUnit } from 'src/engine/core-modules/usage-limit/types/anchored-period-unit.type';

export const PERIOD_UNIT_BY_APPLICATION_FREE_USAGE_PERIOD: Record<
  ApplicationFreeUsagePeriod,
  AnchoredPeriodUnit
> = {
  day: 'day',
  week: 'week',
  month: 'month',
  billingPeriod: 'allowancePeriod',
};
