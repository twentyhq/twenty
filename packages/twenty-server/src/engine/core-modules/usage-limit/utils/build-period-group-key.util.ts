import { type LimitQuotaCounter } from 'src/engine/core-modules/usage-limit/types/limit-quota-counter.type';

export const buildPeriodGroupKey = (
  counter: Pick<
    LimitQuotaCounter,
    'resourceType' | 'periodUnit' | 'periodStart'
  >,
): string =>
  `${counter.resourceType}:${counter.periodUnit}:${counter.periodStart.getTime()}`;
