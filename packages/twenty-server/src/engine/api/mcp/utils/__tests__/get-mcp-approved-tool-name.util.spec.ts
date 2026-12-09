import { getMcpApprovedToolName } from 'src/engine/api/mcp/utils/get-mcp-approved-tool-name.util';

describe('getMcpApprovedToolName', () => {
  it('should approve the tool the client called', () => {
    expect(
      getMcpApprovedToolName({
        toolName: 'publish_front_component',
        toolArguments: { draftId: 'draft' },
      }),
    ).toBe('publish_front_component');
  });

  it('should approve the tool execute_tool runs, not execute_tool itself', () => {
    expect(
      getMcpApprovedToolName({
        toolName: 'execute_tool',
        toolArguments: { toolName: 'publish_front_component', arguments: {} },
      }),
    ).toBe('publish_front_component');
  });

  it('should approve the tool a nested execute_tool input runs', () => {
    expect(
      getMcpApprovedToolName({
        toolName: 'execute_tool',
        toolArguments: {
          arguments: { toolName: 'publish_front_component', arguments: {} },
        },
      }),
    ).toBe('publish_front_component');
  });

  it('should fall back to execute_tool when it names no tool', () => {
    expect(
      getMcpApprovedToolName({ toolName: 'execute_tool', toolArguments: {} }),
    ).toBe('execute_tool');
  });
});
