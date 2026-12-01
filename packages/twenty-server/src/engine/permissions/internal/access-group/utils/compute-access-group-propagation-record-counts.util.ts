/* @license Enterprise */

import { assertUnreachable } from 'twenty-shared/utils';

import { type RecordAccessGroupPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-step.type';

const computeStepRecordCounts = (
  step: RecordAccessGroupPlanStep,
): { totalRecordCount: number; computedRecordCount: number } => {
  switch (step.type) {
    case 'object':
      return {
        totalRecordCount: Math.max(
          step.plannedRecordCount,
          step.computedRecordCount,
        ),
        computedRecordCount: step.computedRecordCount,
      };
    case 'record':
      return {
        totalRecordCount: step.recordIds.length,
        computedRecordCount: 0,
      };
    default:
      return assertUnreachable(step);
  }
};

export const computeAccessGroupPropagationRecordCounts = (
  steps: RecordAccessGroupPlanStep[],
): { totalRecordCount: number; remainingRecordCount: number } =>
  steps.reduce(
    (recordCounts, step) => {
      const { totalRecordCount, computedRecordCount } =
        computeStepRecordCounts(step);

      return {
        totalRecordCount: recordCounts.totalRecordCount + totalRecordCount,
        remainingRecordCount:
          recordCounts.remainingRecordCount +
          (step.isComputed ? 0 : totalRecordCount - computedRecordCount),
      };
    },
    { totalRecordCount: 0, remainingRecordCount: 0 },
  );
