import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';

describe('unwrapToolInput', () => {
  it('unwraps an execute_tool call', () => {
    expect(
      unwrapToolInput({
        toolName: 'execute_tool',
        input: { toolName: 'search_output', arguments: { pattern: 'a' } },
      }),
    ).toEqual({ toolName: 'search_output', toolInput: { pattern: 'a' } });
  });

  it('unwraps an execute_tool call nested inside arguments', () => {
    expect(
      unwrapToolInput({
        toolName: 'execute_tool',
        input: {
          arguments: { toolName: 'search_output', arguments: { pattern: 'a' } },
        },
      }),
    ).toEqual({ toolName: 'search_output', toolInput: { pattern: 'a' } });
  });

  it('leaves an execute_tool call without a tool name as it is', () => {
    const input = { arguments: { pattern: 'a' } };

    expect(unwrapToolInput({ toolName: 'execute_tool', input })).toEqual({
      toolName: 'execute_tool',
      toolInput: input,
    });
  });

  it('leaves other tools as they are', () => {
    const input = { toolName: 'search_output' };

    expect(unwrapToolInput({ toolName: 'learn_tools', input })).toEqual({
      toolName: 'learn_tools',
      toolInput: input,
    });
  });
});
