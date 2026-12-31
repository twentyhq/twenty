import { type McpServerDTO } from 'src/engine/metadata-modules/mcp-server/dtos/mcp-server.dto';
import { buildMcpServerToolOutput } from 'src/engine/metadata-modules/mcp-server/tools/utils/build-mcp-server-tool-output.util';

const buildMcpServer = (overrides: Partial<McpServerDTO>): McpServerDTO =>
  ({
    id: 'mcp-server-id',
    label: 'Linear',
    connectionProviderId: null,
    tools: [],
    toolsSyncedAt: null,
    toolsSyncError: null,
    ...overrides,
  }) as McpServerDTO;

describe('buildMcpServerToolOutput', () => {
  it.each([
    [
      'asks for a sign-in when no account has loaded the tools yet',
      { connectionProviderId: 'connection-provider-id' },
      'Connected the MCP server "Linear". It requires signing in: its tools load once an account is connected from Settings',
    ],
    [
      'reports a failed sync',
      {
        connectionProviderId: 'connection-provider-id',
        toolsSyncError: 'Timed out',
      },
      'Connected the MCP server "Linear", but its tools could not be synced: Timed out',
    ],
    [
      'counts the synced tools',
      {
        connectionProviderId: 'connection-provider-id',
        toolsSyncedAt: new Date(),
      },
      'Connected the MCP server "Linear" with 0 tool(s)',
    ],
  ])('%s', (_title, overrides, message) => {
    expect(
      buildMcpServerToolOutput({
        mcpServer: buildMcpServer(overrides),
        action: 'Connected',
      }),
    ).toMatchObject({ success: true, message });
  });
});
