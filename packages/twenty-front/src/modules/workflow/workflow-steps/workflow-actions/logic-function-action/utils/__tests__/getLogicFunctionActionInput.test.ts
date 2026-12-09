import { getLogicFunctionActionInput } from '@/workflow/workflow-steps/workflow-actions/logic-function-action/utils/getLogicFunctionActionInput';
import { type InputSchema } from 'twenty-shared/workflow';

const inputSchema: InputSchema = [
  {
    type: 'object',
    properties: {
      recipient: { type: 'string' },
      message: { type: 'string' },
    },
  },
];

describe('getLogicFunctionActionInput', () => {
  it('should return the stored input when the function has no input schema', () => {
    expect(
      getLogicFunctionActionInput({
        inputSchema: undefined,
        logicFunctionInput: { recipient: 'Ada' },
      }),
    ).toEqual({ recipient: 'Ada' });
    expect(
      getLogicFunctionActionInput({
        inputSchema: undefined,
        logicFunctionInput: undefined,
      }),
    ).toEqual({});
  });

  it('should complete the stored input with the fields of the input schema', () => {
    expect(
      getLogicFunctionActionInput({
        inputSchema,
        logicFunctionInput: { recipient: 'Ada', removed: 'value' },
      }),
    ).toEqual({ recipient: 'Ada', message: null });
  });

  it('should order the fields by position rather than by stored key order', () => {
    expect(
      Object.keys(
        getLogicFunctionActionInput({
          inputSchema: [
            {
              type: 'object',
              properties: {
                message: { type: 'string', position: 2 },
                sender: { type: 'string', position: 0 },
                recipient: { type: 'string', position: 1 },
              },
            },
          ],
          logicFunctionInput: { message: 'Hello', recipient: 'Ada' },
        }),
      ),
    ).toEqual(['sender', 'recipient', 'message']);
  });
});
