import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const toSaveWorkflowStep = ({
  id,
  name,
  type,
  valid,
  settings,
  position,
  nextStepIds,
}: WorkflowAction) => ({
  id,
  name,
  type,
  valid,
  settings,
  position,
  nextStepIds,
});
