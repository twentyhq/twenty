import { validateConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import {
  TRIGGER_STEP_ID,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { type WorkflowManualTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export const getManualTriggerRuleIssues = ({
  trigger,
}: {
  trigger: WorkflowManualTrigger;
}): WorkflowValidationIssue[] => {
  const validationResult = validateConditionalEvaluationNode({
    node: trigger.settings.conditionalAvailability,
    metadataName: 'commandMenuItem',
  });

  return validationResult.isValid
    ? []
    : [
        {
          severity: 'error',
          code: 'INVALID_SETTING_VALUE',
          message: `The visibility rule cannot be read: ${validationResult.errorMessage}`,
          stepId: TRIGGER_STEP_ID,
          path: 'settings.conditionalAvailability',
        },
      ];
};
