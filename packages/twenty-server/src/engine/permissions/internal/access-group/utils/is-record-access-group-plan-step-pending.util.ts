/* @license Enterprise */

import { type RecordAccessGroupPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-step.type';

export const isRecordAccessGroupPlanStepPending = (
  step: RecordAccessGroupPlanStep,
): boolean =>
  !step.isComputed &&
  !(step.type === 'record' && step.lockedRetry?.isExhausted);
