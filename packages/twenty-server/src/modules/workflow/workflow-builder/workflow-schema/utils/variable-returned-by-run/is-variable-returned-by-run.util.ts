import {
  canRunReadVariable,
  parseVariablePath,
  TRIGGER_STEP_ID,
} from 'twenty-shared/workflow';

import { isReturnedByStep } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/is-returned-by-step.util';
import { isReturnedByTrigger } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/is-returned-by-trigger.util';
import { type WorkflowDataModel } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/workflow-data-model.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export const isVariableReturnedByRun = ({
  variable,
  trigger,
  steps,
  ...dataModel
}: WorkflowDataModel & {
  variable: string;
  trigger: WorkflowTrigger | null | undefined;
  steps: WorkflowAction[];
}): boolean => {
  if (!canRunReadVariable(variable)) {
    return false;
  }

  const [stepId, ...propertyPath] = parseVariablePath(variable);

  return stepId === TRIGGER_STEP_ID
    ? isReturnedByTrigger({ trigger, propertyPath, dataModel })
    : isReturnedByStep({
        step: steps.find(({ id }) => id === stepId),
        propertyPath,
        dataModel,
      });
};
