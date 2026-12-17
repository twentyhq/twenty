import { isDefined } from 'twenty-shared/utils';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { type WorkflowRecordAction } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-record-action.type';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';

export const getRecordStepTargetObjectIssues = ({
  step,
  objectIdByNameSingular,
}: {
  step: WorkflowRecordAction;
} & Pick<
  WorkflowValidationContext,
  'objectIdByNameSingular'
>): WorkflowValidationIssue[] => {
  const { objectName } = step.settings.input;

  if (isDefined(objectIdByNameSingular[objectName])) {
    return [];
  }

  return [
    {
      severity: 'error',
      code: 'OBJECT_NOT_FOUND',
      message: `Step "${step.name ?? step.id}" targets object "${objectName}" which does not exist in this workspace.`,
      stepId: step.id,
    },
  ];
};
