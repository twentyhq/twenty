import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';

describe('unwrapToolInput', () => {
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
});
