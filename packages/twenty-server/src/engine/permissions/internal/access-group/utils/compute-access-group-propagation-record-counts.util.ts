/* @license Enterprise */

import { type AccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/access-group-compute-plan-step.type';

export const computeAccessGroupPropagationRecordCounts = (
  steps: AccessGroupComputePlanStep[],
): { totalRecordCount: number; remainingRecordCount: number } =>
  steps.reduce(
    (recordCounts, step) => {
      const totalRecordCount =
        step.type === 'records'
          ? step.recordIds.length
          : Math.max(step.plannedRecordCount, step.computedRecordCount);
      const computedRecordCount =
        step.type === 'records' ? 0 : step.computedRecordCount;

      return {
        totalRecordCount: recordCounts.totalRecordCount + totalRecordCount,
        remainingRecordCount:
          recordCounts.remainingRecordCount +
          (step.isComputed ? 0 : totalRecordCount - computedRecordCount),
      };
    },
    { totalRecordCount: 0, remainingRecordCount: 0 },
  );
