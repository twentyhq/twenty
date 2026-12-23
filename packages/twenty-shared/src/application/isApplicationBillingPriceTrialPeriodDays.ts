import { MAX_APPLICATION_BILLING_PRICE_TRIAL_PERIOD_DAYS } from '@/application/constants/MaxApplicationBillingPriceTrialPeriodDays';

export const isApplicationBillingPriceTrialPeriodDays = (
  value: unknown,
): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value > 0 &&
  value <= MAX_APPLICATION_BILLING_PRICE_TRIAL_PERIOD_DAYS;
