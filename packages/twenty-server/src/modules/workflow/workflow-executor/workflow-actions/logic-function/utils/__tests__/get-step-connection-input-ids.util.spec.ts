import { getStepConnectionInputIds } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/utils/get-step-connection-input-ids.util';

const CONNECTION_ID = '20202020-0000-4000-8000-000000000001';

describe('getStepConnectionInputIds', () => {
  it('returns the connection ids saved in connection inputs', () => {
    expect(
      getStepConnectionInputIds({
        inputSchema: [
          {
            type: 'object',
            properties: {
              sender: { type: 'connection' },
              message: { type: 'string' },
            },
          },
        ],
        logicFunctionInput: { sender: CONNECTION_ID, message: CONNECTION_ID },
      }),
    ).toEqual([CONNECTION_ID]);
  });

  it('ignores values that are not connection ids', () => {
    expect(
      getStepConnectionInputIds({
        inputSchema: [
          {
            type: 'object',
            properties: {
              sender: { type: 'connection' },
              backup: { type: 'connection' },
            },
          },
        ],
        logicFunctionInput: { sender: '{{trigger.id}}', backup: '' },
      }),
    ).toEqual([]);
  });
});
