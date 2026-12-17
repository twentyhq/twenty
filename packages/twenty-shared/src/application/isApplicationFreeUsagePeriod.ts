import { type ApplicationFreeUsagePeriod } from '@/application/applicationFreeUsageType';
import { APPLICATION_FREE_USAGE_PERIODS } from '@/application/constants/ApplicationFreeUsagePeriods';

export const isApplicationFreeUsagePeriod = (
  value: unknown,
): value is ApplicationFreeUsagePeriod =>
  APPLICATION_FREE_USAGE_PERIODS.some((period) => period === value);
