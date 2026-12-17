import { type LimitQuotaCounter } from 'src/engine/core-modules/usage-limit/types/limit-quota-counter.type';
import { UsageUnit } from 'src/engine/core-modules/usage/enums/usage-unit.enum';
import { type UsageConsumptionRow } from 'src/engine/core-modules/usage/types/usage-consumption-row.type';

export const computeRowConsumed = ({
  row,
  scope,
}: {
  row: Pick<
    UsageConsumptionRow,
    'unit' | 'userCreditsUsedMicro' | 'workspaceCreditsUsedMicro' | 'quantity'
  >;
  scope: Pick<LimitQuotaCounter, 'unit'>;
}): number => {
  if (scope.unit === UsageUnit.USER_CREDIT) {
    return Number(row.userCreditsUsedMicro);
  }

  if (scope.unit === UsageUnit.CREDIT) {
    return Number(row.workspaceCreditsUsedMicro);
  }

  return row.unit === scope.unit ? Number(row.quantity) : 0;
};
