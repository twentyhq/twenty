import { type McpServerDTO } from 'src/engine/metadata-modules/mcp-server/dtos/mcp-server.dto';
import { CreateMcpServerTool } from 'src/engine/metadata-modules/mcp-server/tools/create-mcp-server.tool';
import { DeleteMcpServerTool } from 'src/engine/metadata-modules/mcp-server/tools/delete-mcp-server.tool';
import { ListMcpServersTool } from 'src/engine/metadata-modules/mcp-server/tools/list-mcp-servers.tool';
import { SyncMcpServerToolsTool } from 'src/engine/metadata-modules/mcp-server/tools/sync-mcp-server-tools.tool';
import { UpdateMcpServerTool } from 'src/engine/metadata-modules/mcp-server/tools/update-mcp-server.tool';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const USER_WORKSPACE_ID = '20202020-cccc-4d02-bf25-6aeccf7ea419';
const MCP_SERVER_ID = '20202020-bbbb-4d02-bf25-6aeccf7ea419';

const MCP_SERVER = {
  id: MCP_SERVER_ID,
  name: 'linear',
  label: 'Linear',
  url: 'https://mcp.linear.app/mcp',
  isActive: true,
  signInScope: null,
  tools: [{ name: 'list_issues' }],
  toolsSyncedAt: null,
  toolsSyncError: null,
  applicationId: 'custom-application-id',
} as unknown as McpServerDTO;

const CONTEXT = {
  workspaceId: WORKSPACE_ID,
  userWorkspaceId: USER_WORKSPACE_ID,
};

const buildMcpServerService = (mcpServer: McpServerDTO = MCP_SERVER) => ({
  findAll: jest.fn().mockResolvedValue([mcpServer]),
  create: jest.fn().mockResolvedValue(mcpServer),
  update: jest.fn().mockResolvedValue(mcpServer),
  syncTools: jest.fn().mockResolvedValue(mcpServer),
  delete: jest.fn().mockResolvedValue(mcpServer),
});

describe('MCP server tools', () => {
  it('lists servers with their tool names', async () => {
    const tool = new ListMcpServersTool(buildMcpServerService() as never);

    const result = await tool.execute({ input: {}, context: CONTEXT });

    expect(result.result).toMatchObject({
      count: 1,
      mcpServers: [{ id: MCP_SERVER_ID, toolNames: ['list_issues'] }],
    });
  });

  it('rejects a name the workspace migration would refuse', () => {
    const tool = new CreateMcpServerTool(buildMcpServerService() as never);

    expect(
      tool.inputSchema.safeParse({
        name: 'Linear Server',
        label: 'Linear',
        url: 'https://mcp.linear.app/mcp',
      }).success,
    ).toBe(false);
  });

  it('creates a server as the calling member so a per-user sign-in can sync', async () => {
    const mcpServerService = buildMcpServerService();
    const tool = new CreateMcpServerTool(mcpServerService as never);

    const result = await tool.execute({
      input: tool.inputSchema.parse({
        name: 'linear',
        label: 'Linear',
        url: 'https://mcp.linear.app/mcp',
      }),
      context: CONTEXT,
    });

    expect(mcpServerService.create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'linear' }),
      WORKSPACE_ID,
      USER_WORKSPACE_ID,
    );
    expect(result.message).toBe(
      'Connected the MCP server "Linear" with 1 tool(s)',
    );
  });

  it('reports a failed sync in the message of a saved server', async () => {
    const tool = new SyncMcpServerToolsTool(
      buildMcpServerService({
        ...MCP_SERVER,
        tools: [],
        toolsSyncError: 'Sign-in required',
      }) as never,
    );

    const result = await tool.execute({
      input: { id: MCP_SERVER_ID },
      context: CONTEXT,
    });

    expect(result).toMatchObject({
      success: true,
      message:
        'Synced the MCP server "Linear", but its tools could not be synced: Sign-in required',
    });
  });

  it('sends only the provided properties on update', async () => {
    const mcpServerService = buildMcpServerService();
    const tool = new UpdateMcpServerTool(mcpServerService as never);

    await tool.execute({
      input: tool.inputSchema.parse({ id: MCP_SERVER_ID, isActive: false }),
      context: CONTEXT,
    });

    expect(mcpServerService.update).toHaveBeenCalledWith(
      { id: MCP_SERVER_ID, update: { isActive: false } },
      WORKSPACE_ID,
      USER_WORKSPACE_ID,
    );
  });

  it('deletes a server by id', async () => {
    const mcpServerService = buildMcpServerService();
    const tool = new DeleteMcpServerTool(mcpServerService as never);

    await tool.execute({ input: { id: MCP_SERVER_ID }, context: CONTEXT });

    expect(mcpServerService.delete).toHaveBeenCalledWith(
      MCP_SERVER_ID,
      WORKSPACE_ID,
    );
  });
});
