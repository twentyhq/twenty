import { type LimitQuotaCounter } from 'src/engine/core-modules/usage-limit/types/limit-quota-counter.type';

// A per-user pot is also scoped to the app, so it carries the app next to its spender
export type AppFreeUsageQuotaCounter = Omit<
  LimitQuotaCounter,
  'kind' | 'isDefault'
> & {
  kind: 'appFreeUsage';
  applicationId?: string;
};
