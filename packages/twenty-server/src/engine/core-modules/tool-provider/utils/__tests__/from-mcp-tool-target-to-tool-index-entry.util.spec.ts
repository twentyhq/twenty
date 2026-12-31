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

  it.each([
    [undefined, 'only runs once approved through propose_tool_call.'],
    ['PROPOSE', 'only runs once approved through propose_tool_call.'],
    ['REFUSE', 'cannot ask its reviewer: calling it is refused.'],
    ['ALLOW', 'It may change data.'],
  ] as const)(
    'should say how a tool that may change data runs under the %s policy',
    (destructiveCallPolicy, expectedEnd) => {
      const { description } = fromMcpToolTargetToToolIndexEntry({
        ...buildTarget(null),
        destructiveCallPolicy,
      });

      expect(description.endsWith(expectedEnd)).toBe(true);
    },
  );
});
