import { isWorkflowActionInputOptionsLogicFunction } from 'src/engine/metadata-modules/logic-function/utils/is-workflow-action-input-options-logic-function.util';

const OPTIONS_FUNCTION = {
  applicationId: 'application-1',
  universalIdentifier: 'list-channels',
};

const POST_MESSAGE_ACTION = {
  applicationId: 'application-1',
  deletedAt: null,
  workflowActionTriggerSettings: {
    inputSchema: [
      {
        type: 'object' as const,
        properties: {
          channels: {
            type: 'array' as const,
            items: {
              type: 'string' as const,
              optionsLogicFunctionUniversalIdentifier: 'list-channels',
            },
          },
        },
      },
    ],
  },
};

describe('isWorkflowActionInputOptionsLogicFunction', () => {
  it('should be true when a workflow action of the same application references the function', () => {
    expect(
      isWorkflowActionInputOptionsLogicFunction({
        flatLogicFunction: OPTIONS_FUNCTION,
        workflowActionCandidates: [POST_MESSAGE_ACTION],
      }),
    ).toBe(true);
  });

  it('should be false when the function is not referenced', () => {
    expect(
      isWorkflowActionInputOptionsLogicFunction({
        flatLogicFunction: {
          ...OPTIONS_FUNCTION,
          universalIdentifier: 'read-secrets',
        },
        workflowActionCandidates: [POST_MESSAGE_ACTION],
      }),
    ).toBe(false);
  });

  it('should be false when the reference comes from another application or a deleted action', () => {
    expect(
      isWorkflowActionInputOptionsLogicFunction({
        flatLogicFunction: OPTIONS_FUNCTION,
        workflowActionCandidates: [
          { ...POST_MESSAGE_ACTION, applicationId: 'application-2' },
          { ...POST_MESSAGE_ACTION, deletedAt: '2026-01-01' },
        ],
      }),
    ).toBe(false);
  });
});
