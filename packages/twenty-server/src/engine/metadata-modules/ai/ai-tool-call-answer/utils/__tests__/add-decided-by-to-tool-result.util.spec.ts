import { addDecidedByToToolResult } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/utils/add-decided-by-to-tool-result.util';

describe('addDecidedByToToolResult', () => {
  it('records the member next to the decision', () => {
    expect(
      addDecidedByToToolResult({
        toolResult: {
          success: true,
          message: 'Rejected',
          result: { status: 'rejected' },
        },
        workspaceMemberId: 'member-1',
      }),
    ).toEqual({
      success: true,
      message: 'Rejected',
      result: { status: 'rejected', decidedByWorkspaceMemberId: 'member-1' },
    });
  });

  it('replaces the member of an earlier decision', () => {
    expect(
      addDecidedByToToolResult({
        toolResult: {
          result: {
            status: 'approved',
            decidedByWorkspaceMemberId: 'member-1',
          },
        },
        workspaceMemberId: 'member-2',
      }),
    ).toEqual({
      result: { status: 'approved', decidedByWorkspaceMemberId: 'member-2' },
    });
  });

  it('leaves an output without a result as it is', () => {
    const toolResult = { success: false, error: 'Tool failed' };

    expect(
      addDecidedByToToolResult({ toolResult, workspaceMemberId: 'member-1' }),
    ).toBe(toolResult);
  });
});
