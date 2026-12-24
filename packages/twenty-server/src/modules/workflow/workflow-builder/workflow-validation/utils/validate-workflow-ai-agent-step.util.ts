import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import {
  getWorkflowAiAgentStepConfigIssues,
  isWorkflowAiAgentGenerateStep,
  WORKFLOW_AI_AGENT_STEP_CONFIG_ISSUE_MESSAGES,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { type WorkflowAiAgentAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const validateWorkflowAiAgentStep = ({
  step,
}: {
  step: Pick<WorkflowAiAgentAction, 'id' | 'name'> & {
    settings: Pick<WorkflowAiAgentAction['settings'], 'input' | 'outputSchema'>;
  };
}): WorkflowValidationIssue[] => {
  const issues: WorkflowValidationIssue[] = [];

  const input = step.settings?.input ?? {};
  const stepLabel = step.name ?? step.id;

  for (const issueCode of getWorkflowAiAgentStepConfigIssues(input)) {
    issues.push({
      severity: 'error',
      code: 'AI_AGENT_CONFLICTING_CONFIG',
      message: `AI step "${stepLabel}": ${WORKFLOW_AI_AGENT_STEP_CONFIG_ISSUE_MESSAGES[issueCode]}`,
      stepId: step.id,
    });
  }

  if (
    isWorkflowAiAgentGenerateStep(input) &&
    !isNonEmptyString(input.prompt?.trim())
  ) {
    issues.push({
      severity: 'error',
      code: 'MISSING_SETTING',
      message: `AI step "${stepLabel}" has no prompt.`,
      stepId: step.id,
      path: 'settings.input.prompt',
    });
  }

  const outputSchema = step.settings?.outputSchema;
  const hasWorkflowOutputSchema =
    isDefined(outputSchema) && Object.keys(outputSchema).length > 0;

  if (!hasWorkflowOutputSchema) {
    issues.push({
      severity: 'warning',
      code: 'AI_AGENT_MISSING_OUTPUT_VARIABLE',
      message: `AI step "${stepLabel}" has no output variable defined. Downstream steps won't be able to reference its result.`,
      stepId: step.id,
    });
  }

  return issues;
};
