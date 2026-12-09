import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { deleteMcpServer } from 'test/integration/metadata/suites/utils/mcp-server-test.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

type McpServerResult = { id: string; name: string; label: string };

type ListedMcpServers = { mcpServers: McpServerResult[]; count: number };

describe('MCP server tools (integration)', () => {
  let mcpServerId: string | undefined;

  beforeAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_MCP_SERVERS_ENABLED,
      value: true,
      expectToFail: false,
    });
  });

  afterAll(async () => {
    if (isDefined(mcpServerId)) {
      await deleteMcpServer(mcpServerId);
    }
  });

  const listMcpServerIds = async (): Promise<string[]> => {
    const output = await executeToolThroughMcp<ListedMcpServers>({
      toolName: 'list_mcp_servers',
      toolArguments: {},
    });

    expect(output.success).toBe(true);

    return (output.result?.mcpServers ?? []).map(({ id }) => id);
  };

  it('should connect, rename and delete an MCP server', async () => {
    const created = await executeToolThroughMcp<McpServerResult>({
      toolName: 'create_mcp_server',
      toolArguments: {
        name: 'mcp_tools_probe',
        label: 'Probe',
        url: 'https://docs.example.com/mcp',
      },
    });

    expect(created.success).toBe(true);
    mcpServerId = created.result?.id;
    jestExpectToBeDefined(mcpServerId);
    expect(await listMcpServerIds()).toContain(mcpServerId);

    const updated = await executeToolThroughMcp<McpServerResult>({
      toolName: 'update_mcp_server',
      toolArguments: { id: mcpServerId, label: 'Docs probe' },
    });

    expect(updated.result).toMatchObject({
      id: mcpServerId,
      name: 'mcp_tools_probe',
      label: 'Docs probe',
    });

    const deleted = await executeToolThroughMcp({
      toolName: 'delete_mcp_server',
      toolArguments: { id: mcpServerId },
    });

    expect(deleted.success).toBe(true);
    expect(await listMcpServerIds()).not.toContain(mcpServerId);
    mcpServerId = undefined;
  });

  it('should refuse a name that tools cannot be named after', async () => {
    const created = await executeToolThroughMcp<McpServerResult>({
      toolName: 'create_mcp_server',
      toolArguments: {
        name: 'Docs Server',
        label: 'Docs',
        url: 'https://docs.example.com/mcp',
      },
    });

    expect(created.success).toBe(false);
  });
});
