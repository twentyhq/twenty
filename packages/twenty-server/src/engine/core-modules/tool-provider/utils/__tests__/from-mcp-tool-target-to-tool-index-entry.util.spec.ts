import { fromMcpToolTargetToToolIndexEntry } from 'src/engine/core-modules/tool-provider/utils/from-mcp-tool-target-to-tool-index-entry.util';
import { type McpToolTarget } from 'src/engine/core-modules/tool-provider/types/mcp-tool-target.type';

const buildTarget = (
  annotations: McpToolTarget['tool']['annotations'],
): McpToolTarget => ({
  name: 'linear_create_issue',
  mcpServer: {
    id: 'mcp-server-id',
    workspaceId: 'workspace-id',
    name: 'linear',
    label: 'Linear',
    url: 'https://mcp.linear.app/mcp',
    connectionProviderId: null,
  },
  tool: {
    name: 'create_issue',
    description: 'Create an issue',
    inputSchema: { type: 'object' },
    annotations,
  },
});

describe('fromMcpToolTargetToToolIndexEntry', () => {
  it('should carry a read-only tool as read-only and closed world when the server says so', () => {
    expect(
      fromMcpToolTargetToToolIndexEntry(
        buildTarget({ readOnlyHint: true, openWorldHint: false }),
      ),
    ).toMatchObject({ isReadOnly: true });
    expect(
      fromMcpToolTargetToToolIndexEntry(
        buildTarget({ readOnlyHint: true, openWorldHint: false }),
      ),
    ).not.toHaveProperty('isOpenWorld');
  });

  it('should treat a tool without annotations as a destructive open-world write, as MCP defaults do', () => {
    const entry = fromMcpToolTargetToToolIndexEntry(buildTarget(null));

    expect(entry).toMatchObject({ isDestructive: true, isOpenWorld: true });
    expect(entry).not.toHaveProperty('isReadOnly');
  });

  it('should not flag a write the server marks as non-destructive', () => {
    expect(
      fromMcpToolTargetToToolIndexEntry(
        buildTarget({ destructiveHint: false }),
      ),
    ).not.toHaveProperty('isDestructive');
  });

  it('should only mention propose_tool_call where someone can approve the call', () => {
    expect(
      fromMcpToolTargetToToolIndexEntry(buildTarget(null)).description,
    ).toContain('propose_tool_call');

    const { description } = fromMcpToolTargetToToolIndexEntry({
      ...buildTarget(null),
      isApprovalUnavailable: true,
    });

    expect(description).toContain('nobody can approve it');
    expect(description).not.toContain('propose_tool_call');
  });
});
