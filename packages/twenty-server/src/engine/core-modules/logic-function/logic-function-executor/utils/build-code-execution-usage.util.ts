import { computeLogicFunctionExecutionCreditsMicro } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/compute-logic-function-execution-credits-micro.util';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { type UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { UsageUnit } from 'src/engine/core-modules/usage/enums/usage-unit.enum';
import { type RecordUsageInput } from 'src/engine/core-modules/usage/types/record-usage-input.type';
import { type UsageSpenders } from 'src/engine/core-modules/usage/types/usage-spenders.type';

export const buildCodeExecutionUsage = ({
  durationMs,
  isBillingExempt,
  resourceType,
  resourceId,
  spenders,
}: {
  durationMs: number;
  isBillingExempt: boolean;
  resourceType: UsageResourceType;
  resourceId: string | null;
  spenders: UsageSpenders;
}): RecordUsageInput[] => {
  const { invocationCreditsMicro, durationCreditsMicro, billedDurationMs } =
    computeLogicFunctionExecutionCreditsMicro({ durationMs, isBillingExempt });

  return [
    {
      resourceType,
      operationType: UsageOperationType.CODE_EXECUTION,
      creditsUsedMicro: invocationCreditsMicro,
      quantity: 1,
      unit: UsageUnit.INVOCATION,
      resourceId,
      spenders,
    },
    {
      resourceType,
      operationType: UsageOperationType.CODE_EXECUTION,
      creditsUsedMicro: durationCreditsMicro,
      quantity: billedDurationMs,
      unit: UsageUnit.MILLISECOND,
      resourceId,
      spenders,
    },
  ];
};
