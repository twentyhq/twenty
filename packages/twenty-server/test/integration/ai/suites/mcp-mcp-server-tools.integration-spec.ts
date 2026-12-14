import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  type ApplicationWithVariable,
  setupApplicationWithVariable,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-variable.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { deleteMcpServer } from 'test/integration/metadata/suites/utils/mcp-server-test.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

type McpServerResult = { id: string; name: string; label: string };

type ListedMcpServers = { mcpServers: McpServerResult[]; count: number };

describe('MCP server tools (integration)', () => {
  let mcpServerId: string | undefined;
  let application: ApplicationWithVariable;
  let applicationToken: string;

  beforeAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_MCP_SERVERS_ENABLED,
      value: true,
      expectToFail: false,
    });

    application = await setupApplicationWithVariable({
      name: 'MCP Server Tools Probe',
      variableKey: 'MCP_SERVER_TOOLS_PROBE',
      permissionFlagUniversalIdentifiers: [
        SystemPermissionFlag.API_KEYS_AND_WEBHOOKS,
      ],
    });

    applicationToken = (
      await generateAppleAdminApplicationTokenPair({
        applicationId: application.id,
      })
    ).applicationAccessToken.token;
  });

  afterAll(async () => {
    if (isDefined(mcpServerId)) {
      await deleteMcpServer({ id: mcpServerId });
    }

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: application.universalIdentifier,
    });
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

    for (const [toolName, toolArguments] of [
      ['update_mcp_server', { id: mcpServerId, label: 'Hijacked' }],
      ['sync_mcp_server_tools', { id: mcpServerId }],
      ['delete_mcp_server', { id: mcpServerId }],
    ] as const) {
      const output = await executeToolThroughMcp({
        toolName,
        toolArguments,
        token: applicationToken,
      });

      expect(output.success).toBe(false);
    }

    expect(await listMcpServerIds()).toContain(mcpServerId);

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
