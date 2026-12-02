/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type RecordAccessGroupPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-step.type';

export const resetRecordAccessGroupPlanStepLockedRetry = (
  step: RecordAccessGroupPlanStep,
): RecordAccessGroupPlanStep => {
  if (step.type !== 'record' || !isDefined(step.lockedRetry)) {
    return step;
  }

  return {
    ...step,
    lockedRetry: { attemptCount: 0, retryAt: Date.now(), isExhausted: false },
  };
};
