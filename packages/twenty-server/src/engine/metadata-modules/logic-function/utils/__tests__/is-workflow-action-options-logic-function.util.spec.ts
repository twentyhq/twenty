import { type FlatLogicFunctionMaps } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function-maps.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { isWorkflowActionOptionsLogicFunction } from 'src/engine/metadata-modules/logic-function/utils/is-workflow-action-options-logic-function.util';

const OPTIONS_FUNCTION = {
  applicationId: 'application-1',
  universalIdentifier: 'list-channels',
};

const buildMaps = (
  workflowAction: Partial<FlatLogicFunction>,
): Pick<FlatLogicFunctionMaps, 'byUniversalIdentifier'> => ({
  byUniversalIdentifier: {
    'post-message': {
      applicationId: 'application-1',
      deletedAt: null,
      workflowActionTriggerSettings: {
        inputSchema: [
          {
            type: 'object',
            properties: {
              channels: {
                type: 'array',
                items: {
                  type: 'string',
                  optionsLogicFunctionUniversalIdentifier: 'list-channels',
                },
              },
            },
          },
        ],
      },
      ...workflowAction,
    } as FlatLogicFunction,
  },
});

describe('isWorkflowActionOptionsLogicFunction', () => {
  it('should be true when a workflow action of the same application references the function', () => {
    expect(
      isWorkflowActionOptionsLogicFunction({
        flatLogicFunction: OPTIONS_FUNCTION,
        flatLogicFunctionMaps: buildMaps({}),
      }),
    ).toBe(true);
  });

  it('should be false when the function is not referenced', () => {
    expect(
      isWorkflowActionOptionsLogicFunction({
        flatLogicFunction: {
          ...OPTIONS_FUNCTION,
          universalIdentifier: 'read-secrets',
        },
        flatLogicFunctionMaps: buildMaps({}),
      }),
    ).toBe(false);
  });

  it('should be false when the reference comes from another application or a deleted action', () => {
    expect(
      isWorkflowActionOptionsLogicFunction({
        flatLogicFunction: OPTIONS_FUNCTION,
        flatLogicFunctionMaps: buildMaps({ applicationId: 'application-2' }),
      }),
    ).toBe(false);
    expect(
      isWorkflowActionOptionsLogicFunction({
        flatLogicFunction: OPTIONS_FUNCTION,
        flatLogicFunctionMaps: buildMaps({ deletedAt: '2026-01-01' }),
      }),
    ).toBe(false);
  });
});
