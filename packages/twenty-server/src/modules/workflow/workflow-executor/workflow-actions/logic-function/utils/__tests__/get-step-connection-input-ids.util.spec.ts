import { getStepConnectionInputIds } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/utils/get-step-connection-input-ids.util';

const LOGIC_FUNCTION_ID = '20202020-0000-4000-8000-0000000000f1';
const CONNECTION_ID = '20202020-0000-4000-8000-000000000001';

const INPUT_SCHEMA = [
  {
    type: 'object' as const,
    properties: {
      sender: { type: 'connection' as const },
      message: { type: 'string' as const },
      options: {
        type: 'object' as const,
        properties: { backup: { type: 'connection' as const } },
      },
    },
  },
];

describe('getStepConnectionInputIds', () => {
  it('returns the connection ids saved in connection inputs, nested ones included', () => {
    expect(
      getStepConnectionInputIds({
        logicFunctionId: LOGIC_FUNCTION_ID,
        inputSchema: INPUT_SCHEMA,
        savedInput: {
          logicFunctionId: LOGIC_FUNCTION_ID,
          logicFunctionInput: {
            sender: CONNECTION_ID,
            message: CONNECTION_ID,
            options: { backup: CONNECTION_ID },
          },
        },
      }),
    ).toEqual([CONNECTION_ID, CONNECTION_ID]);
  });

  it('ignores values that are not connection ids', () => {
    expect(
      getStepConnectionInputIds({
        logicFunctionId: LOGIC_FUNCTION_ID,
        inputSchema: INPUT_SCHEMA,
        savedInput: {
          logicFunctionId: LOGIC_FUNCTION_ID,
          logicFunctionInput: { sender: '{{trigger.id}}', options: {} },
        },
      }),
    ).toEqual([]);
  });

  it('grants nothing when the step names its function through a variable', () => {
    expect(
      getStepConnectionInputIds({
        logicFunctionId: LOGIC_FUNCTION_ID,
        inputSchema: INPUT_SCHEMA,
        savedInput: {
          logicFunctionId: '{{trigger.logicFunctionId}}',
          logicFunctionInput: { sender: CONNECTION_ID },
        },
      }),
    ).toEqual([]);
  });
});
