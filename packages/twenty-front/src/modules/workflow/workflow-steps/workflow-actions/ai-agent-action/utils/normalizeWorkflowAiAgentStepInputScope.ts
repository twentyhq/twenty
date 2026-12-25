import { type WorkflowAiAgentStepInput } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentStepInput';
import { aiRunScopeSchema } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

// steps saved before the 2-76 upgrade can still hold a legacy scope
export const normalizeWorkflowAiAgentStepInputScope = (
  input: WorkflowAiAgentStepInput,
): WorkflowAiAgentStepInput => {
  if (!isDefined(input.scope)) {
    return input;
  }

  const parsedScope = aiRunScopeSchema.safeParse(input.scope);

  return parsedScope.success ? { ...input, scope: parsedScope.data } : input;
};
