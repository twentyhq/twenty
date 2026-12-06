/* @license Enterprise */

import { type RecordAccessGroupPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-step.type';
import { isRecordAccessGroupPlanStepPending } from 'src/engine/permissions/internal/access-group/utils/is-record-access-group-plan-step-pending.util';

export const updateNextRecordAccessGroupPlanStep = ({
  steps,
  updateStep,
}: {
  steps: RecordAccessGroupPlanStep[];
  updateStep: (step: RecordAccessGroupPlanStep) => RecordAccessGroupPlanStep;
}): RecordAccessGroupPlanStep[] => {
  const nextStepIndex = steps.findIndex(isRecordAccessGroupPlanStepPending);

  return steps.map((step, index) =>
    index === nextStepIndex ? updateStep(step) : step,
  );
};
