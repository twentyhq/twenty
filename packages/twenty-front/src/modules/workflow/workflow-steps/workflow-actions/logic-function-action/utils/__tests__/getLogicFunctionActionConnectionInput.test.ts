import { getLogicFunctionActionConnectionInput } from '@/workflow/workflow-steps/workflow-actions/logic-function-action/utils/getLogicFunctionActionConnectionInput';
import { type InputSchema } from 'twenty-shared/workflow';

const inputSchema: InputSchema = [
  {
    type: 'object',
    properties: {
      sender: { type: 'string', format: 'connection' },
      username: { type: 'string' },
      message: { type: 'string' },
    },
  },
];

describe('getLogicFunctionActionConnectionInput', () => {
  it('should select the connected account in every connection field', () => {
    expect(
      getLogicFunctionActionConnectionInput({
        inputSchema,
        connectedAccountId: 'connected-account-id',
      }),
    ).toEqual({ sender: 'connected-account-id' });
  });

  it('should leave the input empty without a connected account', () => {
    expect(
      getLogicFunctionActionConnectionInput({
        inputSchema,
        connectedAccountId: undefined,
      }),
    ).toEqual({});
  });

  it('should leave the input empty without an input schema', () => {
    expect(
      getLogicFunctionActionConnectionInput({
        inputSchema: undefined,
        connectedAccountId: 'connected-account-id',
      }),
    ).toEqual({});
  });
});
