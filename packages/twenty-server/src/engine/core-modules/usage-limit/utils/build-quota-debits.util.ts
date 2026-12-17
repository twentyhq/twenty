import { type QuotaCounter } from 'src/engine/core-modules/usage-limit/types/quota-counter.type';
import { type QuotaDebit } from 'src/engine/core-modules/usage-limit/types/quota-debit.type';
import {
  computeQuotaConsumed,
  type QuotaConsumptionScope,
} from 'src/engine/core-modules/usage-limit/utils/compute-quota-consumed.util';
import { isWorkspaceCreditLimitCounter } from 'src/engine/core-modules/usage-limit/utils/is-workspace-credit-limit-counter.util';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { UsageUnit } from 'src/engine/core-modules/usage/enums/usage-unit.enum';
import { type RecordUsageInput } from 'src/engine/core-modules/usage/types/record-usage-input.type';
import { fromRecordUsageInputToUsageConsumptionRow } from 'src/engine/core-modules/usage/utils/from-record-usage-input-to-usage-consumption-row.util';
import { isValidCreditAmountMicro } from 'src/engine/core-modules/usage/utils/is-valid-credit-amount-micro.util';

const ALLOWANCE_CONSUMPTION_SCOPE: QuotaConsumptionScope = {
  operationTypes: [UsageOperationType.ALL],
  spenderType: 'workspace',
  spenderId: null,
  unit: UsageUnit.CREDIT,
};

const isUserCreditsCounter = (counter: QuotaCounter): boolean =>
  counter.kind === 'userAllowance' || counter.kind === 'appFreeUsage';

const findDebitSplit = (counter: QuotaCounter): QuotaDebit['split'] => {
  if (counter.kind === 'userAllowance') {
    return { kind: 'userCredits', limitValue: counter.limitValue };
  }

  // An app's free usage always spills to workspace credits, whatever the user credits fallback
  if (counter.kind === 'appFreeUsage') {
    return {
      kind: 'userCredits',
      limitValue: counter.limitValue,
      isFallbackForced: true,
    };
  }

  return counter.kind === 'workspaceAllowance' ||
    isWorkspaceCreditLimitCounter(counter)
    ? { kind: 'workspaceCredits' }
    : null;
};

export const buildQuotaDebits = ({
  counters,
  events,
}: {
  counters: QuotaCounter[];
  events: RecordUsageInput[];
}): QuotaDebit[] => {
  const debits = counters.flatMap((counter) => {
    const amount =
      counter.kind === 'workspaceAllowance'
        ? computeQuotaConsumed({
            rows: events.map(fromRecordUsageInputToUsageConsumptionRow),
            scope: ALLOWANCE_CONSUMPTION_SCOPE,
          })
        : computeQuotaConsumed({
            rows: events
              .filter(
                (event) =>
                  counter.resourceType === UsageResourceType.ALL ||
                  event.resourceType === counter.resourceType,
              )
              .map(fromRecordUsageInputToUsageConsumptionRow),
            scope: isUserCreditsCounter(counter)
              ? { ...counter, unit: UsageUnit.CREDIT }
              : counter,
          });

    return amount > 0 && isValidCreditAmountMicro(amount)
      ? [{ counter, amount }]
      : [];
  });

  const hasUserCreditsDebit = debits.some(({ counter }) =>
    isUserCreditsCounter(counter),
  );

  return debits.map((debit) => ({
    ...debit,
    split: hasUserCreditsDebit ? findDebitSplit(debit.counter) : null,
  }));
};
