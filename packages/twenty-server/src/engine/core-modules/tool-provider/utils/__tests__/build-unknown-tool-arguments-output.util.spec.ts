import { buildUnknownToolArgumentsOutput } from 'src/engine/core-modules/tool-provider/utils/build-unknown-tool-arguments-output.util';

const CLOSED_SCHEMA = {
  type: 'object',
  properties: { select: { type: 'array' }, filter: { type: 'object' } },
  additionalProperties: false,
};

describe('buildUnknownToolArgumentsOutput', () => {
  it('should name the arguments a closed schema does not accept', () => {
    expect(
      buildUnknownToolArgumentsOutput({
        toolName: 'find_many_people',
        inputSchema: CLOSED_SCHEMA,
        args: { select: ['id'], city: { eq: 'Paris' } },
      }),
    ).toEqual({
      success: false,
      message: 'Invalid arguments for find_many_people',
      error:
        'find_many_people did not run. Check unknown argument(s) city. Accepted arguments: select, filter. Correct only the invalid arguments and keep the others unchanged.',
    });
  });

  it('should accept arguments the schema declares', () => {
    expect(
      buildUnknownToolArgumentsOutput({
        toolName: 'find_many_people',
        inputSchema: CLOSED_SCHEMA,
        args: { select: ['id'], filter: {} },
      }),
    ).toBeUndefined();
  });

  it('should leave open schemas to the tool', () => {
    expect(
      buildUnknownToolArgumentsOutput({
        toolName: 'run_logic_function',
        inputSchema: { ...CLOSED_SCHEMA, additionalProperties: true },
        args: { anything: 1 },
      }),
    ).toBeUndefined();
  });
});
