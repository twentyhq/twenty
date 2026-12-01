/* @license Enterprise */

import { type RecordAccessGroupPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-step.type';

export const computeAccessGroupPropagationRecordCounts = (
  steps: RecordAccessGroupPlanStep[],
): { totalRecordCount: number; remainingRecordCount: number } =>
  steps.reduce(
    (recordCounts, step) => {
      const totalRecordCount =
        step.type === 'record'
          ? step.recordIds.length
          : Math.max(step.plannedRecordCount, step.computedRecordCount);
      const computedRecordCount =
        step.type === 'record' ? 0 : step.computedRecordCount;

      return {
        totalRecordCount: recordCounts.totalRecordCount + totalRecordCount,
        remainingRecordCount:
          recordCounts.remainingRecordCount +
          (step.isComputed ? 0 : totalRecordCount - computedRecordCount),
      };
    },
    { totalRecordCount: 0, remainingRecordCount: 0 },
  );
