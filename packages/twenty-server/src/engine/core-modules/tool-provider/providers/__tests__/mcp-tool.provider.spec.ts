import { Test } from '@nestjs/testing';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { McpToolProvider } from 'src/engine/core-modules/tool-provider/providers/mcp-tool.provider';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatMcpServer } from 'src/engine/metadata-modules/flat-mcp-server/types/flat-mcp-server.type';
import { McpServerToolCallService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-tool-call.service';

const CONTEXT = { workspaceId: 'workspace-id', userWorkspaceId: 'user-id' };

const buildMcpServer = (overrides: Partial<FlatMcpServer>) =>
  ({
    id: 'docs-id',
    universalIdentifier: 'docs-universal-identifier',
    workspaceId: 'workspace-id',
    name: 'docs',
    label: 'Docs',
    url: 'https://docs.example.com/mcp',
    connectionProviderId: null,
    isActive: true,
    tools: [
      {
        name: 'search_docs',
        description: null,
        inputSchema: { type: 'object' },
        annotations: null,
      },
    ],
    toolsSyncedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }) as FlatMcpServer;

const buildProvider = async (mcpServers: FlatMcpServer[]) => {
  const getOrRecomputeManyOrAllFlatEntityMaps = jest.fn().mockResolvedValue({
    flatMcpServerMaps: mcpServers.reduce<FlatEntityMaps<FlatMcpServer>>(
      (flatEntityMaps, flatEntity) =>
        addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
      createEmptyFlatEntityMaps(),
    ),
  });
  const callTool = jest.fn();
  const module = await Test.createTestingModule({
    providers: [
      McpToolProvider,
      { provide: FeatureFlagService, useValue: {} },
      {
        provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
        useValue: { getOrRecomputeManyOrAllFlatEntityMaps },
      },
      { provide: McpServerToolCallService, useValue: { callTool } },
    ],
  }).compile();

  return {
    callTool,
    getOrRecomputeManyOrAllFlatEntityMaps,
    provider: module.get(McpToolProvider),
  };
};

describe('McpToolProvider', () => {
  it('should offer the cached tools of active servers, reading the servers once', async () => {
    const { provider, getOrRecomputeManyOrAllFlatEntityMaps } =
      await buildProvider([
        buildMcpServer({}),
        buildMcpServer({
          id: 'never-synced-id',
          universalIdentifier: 'never-synced-universal-identifier',
          name: 'never_synced',
          tools: [],
          toolsSyncedAt: null,
        }),
        buildMcpServer({
          id: 'inactive-id',
          universalIdentifier: 'inactive-universal-identifier',
          name: 'inactive',
          isActive: false,
        }),
      ]);

    const descriptors = await provider.generateDescriptors(CONTEXT);

    expect(descriptors.map(({ name }) => name)).toEqual([
      'mcp__docs__search_docs',
    ]);
    expect(getOrRecomputeManyOrAllFlatEntityMaps).toHaveBeenCalledTimes(1);
  });

  it('should tell the model to learn the tools again when the server no longer knows one', async () => {
    const { provider, callTool } = await buildProvider([buildMcpServer({})]);

    callTool.mockResolvedValue({
      output: { success: false, error: 'Unknown tool' },
      isToolUnknownToServer: true,
    });

    const output = await provider.execute({
      descriptor: {
        name: 'mcp__docs__search_docs',
        executionRef: {
          kind: 'mcp_server_tool',
          mcpServerId: 'docs-id',
          toolName: 'search_docs',
        },
      } as ToolDescriptor,
      args: {},
      context: { ...CONTEXT, approvedToolName: 'mcp__docs__search_docs' },
    });

    expect(callTool).toHaveBeenCalledWith(
      expect.objectContaining({
        toolName: 'search_docs',
        userWorkspaceId: 'user-id',
      }),
    );
    expect(output).toMatchObject({
      success: false,
      message: expect.stringContaining('its tool list was refreshed'),
    });
  });
});
