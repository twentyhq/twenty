import { type WorkflowAiAgentStepInput } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentStepInput';
import { normalizeWorkflowAiAgentStepInputScope } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/utils/normalizeWorkflowAiAgentStepInputScope';

describe('normalizeWorkflowAiAgentStepInputScope', () => {
  it('converts a legacy scope to records permissions', () => {
    const input = {
      agentId: 'agent-id',
      scope: {
        canReadAllObjectRecords: true,
        objectPermissions: [
          { objectUniversalIdentifier: 'person', canUpdateObjectRecords: true },
        ],
      },
    } as unknown as WorkflowAiAgentStepInput;

    expect(
      normalizeWorkflowAiAgentStepInputScope(input).scope?.recordsPermissions,
    ).toMatchObject({
      canReadAllRecords: true,
      objects: [
        { objectUniversalIdentifier: 'person', canUpdateAllRecords: true },
      ],
    });
  });

  it('keeps an input without scope unchanged', () => {
    const input = { agentId: 'agent-id' } as WorkflowAiAgentStepInput;

    expect(normalizeWorkflowAiAgentStepInputScope(input)).toBe(input);
  });
});
