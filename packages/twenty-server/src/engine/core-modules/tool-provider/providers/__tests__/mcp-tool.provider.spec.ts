import { Test } from '@nestjs/testing';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { McpToolProvider } from 'src/engine/core-modules/tool-provider/providers/mcp-tool.provider';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { McpServerToolCallService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-tool-call.service';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';

const WORKSPACE_ID = 'workspace-id';
const CRM_APPLICATION_ID = 'crm-application-id';

const MCP_SERVER = {
  id: 'mcp-server-id',
  universalIdentifier: 'mcp-server',
  label: 'CRM',
  isActive: true,
  applicationId: CRM_APPLICATION_ID,
  tools: [
    { name: 'search', annotations: { readOnlyHint: true } },
    { name: 'delete', annotations: { destructiveHint: true } },
  ],
};

const buildProvider = async (unreachableApplicationIds: string[]) => {
  const callTool = jest.fn().mockResolvedValue({
    output: { success: true, message: 'ok' },
    isToolUnknownToServer: false,
  });

  const testingModule = await Test.createTestingModule({
    providers: [
      McpToolProvider,
      {
        provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
        useValue: {
          getOrRecomputeManyOrAllFlatEntityMaps: async () => ({
            flatMcpServerMaps: {
              byUniversalIdentifier: {
                [MCP_SERVER.universalIdentifier]: MCP_SERVER,
              },
            },
          }),
        },
      },
      {
        provide: ApplicationAccessService,
        useValue: {
          filterReachable: async <TItem extends { applicationId: string }>({
            items,
          }: {
            items: TItem[];
          }) =>
            items.filter(
              ({ applicationId }) =>
                !unreachableApplicationIds.includes(applicationId),
            ),
        },
      },
      { provide: McpServerToolCallService, useValue: { callTool } },
    ],
  })
    .useMocker(() => ({}))
    .compile();

  return { provider: testingModule.get(McpToolProvider), callTool };
};

const context = {
  workspaceId: WORKSPACE_ID,
  authContext: {
    type: 'user',
    workspace: { id: WORKSPACE_ID, workspaceCustomApplicationId: 'custom' },
  } as unknown as WorkspaceAuthContext,
} as ToolContext;

const executeTool = (
  provider: McpToolProvider,
  toolName: string,
  contextOverride: Partial<ToolContext> = {},
) =>
  provider.execute({
    descriptor: {
      name: `crm_${toolName}`,
      executionRef: {
        kind: 'mcp_server_tool',
        mcpServerId: MCP_SERVER.id,
        toolName,
      },
    },
    args: {},
    context: { ...context, ...contextOverride },
  } as unknown as Parameters<McpToolProvider['execute']>[0]);

describe('McpToolProvider', () => {
  it('calls a tool of an MCP server whose application the caller is authorized for', async () => {
    const { provider, callTool } = await buildProvider([]);

    await expect(executeTool(provider, 'search')).resolves.toMatchObject({
      success: true,
    });
    expect(callTool).toHaveBeenCalled();
  });

  it('refuses a tool of an MCP server whose application the caller is not authorized for', async () => {
    const { provider, callTool } = await buildProvider([CRM_APPLICATION_ID]);

    await expect(executeTool(provider, 'search')).resolves.toMatchObject({
      success: false,
    });
    expect(callTool).not.toHaveBeenCalled();
  });

  it.each([
    [{}, 'propose_tool_call'],
    [{ isApprovalUnavailable: true }, 'nobody can approve it in this run'],
  ])(
    'refuses an unapproved tool that may change data (%j)',
    async (contextOverride, expectedError) => {
      const { provider, callTool } = await buildProvider([]);

      await expect(
        executeTool(provider, 'delete', contextOverride),
      ).resolves.toMatchObject({
        success: false,
        error: expect.stringContaining(expectedError),
      });
      expect(callTool).not.toHaveBeenCalled();
    },
  );

  it('runs a tool that may change data once approved', async () => {
    const { provider, callTool } = await buildProvider([]);

    await expect(
      executeTool(provider, 'delete', { approvedToolName: 'crm_delete' }),
    ).resolves.toMatchObject({ success: true });
    expect(callTool).toHaveBeenCalled();
  });
});
