import { type AppFreeUsageQuotaCounter } from 'src/engine/core-modules/usage-limit/types/app-free-usage-quota-counter.type';
import { type QuotaCounter } from 'src/engine/core-modules/usage-limit/types/quota-counter.type';

export type BlockingQuotaCounter = Exclude<
  QuotaCounter,
  AppFreeUsageQuotaCounter
>;
