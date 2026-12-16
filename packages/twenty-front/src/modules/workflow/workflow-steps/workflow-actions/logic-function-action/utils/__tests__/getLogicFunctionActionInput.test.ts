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
});
