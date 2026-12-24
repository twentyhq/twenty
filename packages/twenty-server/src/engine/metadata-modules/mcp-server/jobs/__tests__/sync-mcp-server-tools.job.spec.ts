import { Test } from '@nestjs/testing';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatMcpServer } from 'src/engine/metadata-modules/flat-mcp-server/types/flat-mcp-server.type';
import { SyncMcpServerToolsJob } from 'src/engine/metadata-modules/mcp-server/jobs/sync-mcp-server-tools.job';
import { McpServerToolSyncService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-tool-sync.service';

const MCP_SERVER = {
  id: 'mcp-server-id',
  universalIdentifier: 'mcp-server-universal-identifier',
  workspaceId: 'workspace-id',
  url: 'https://docs.example.com/mcp',
  connectionProviderId: 'connection-provider-id',
  isActive: true,
  toolsSyncedAt: null,
} as FlatMcpServer;

const JOB_DATA = {
  workspaceId: 'workspace-id',
  mcpServerId: 'mcp-server-id',
  userWorkspaceId: 'user-workspace-id',
};

const runJob = async ({
  mcpServer,
  isSynced = true,
}: {
  mcpServer?: FlatMcpServer;
  isSynced?: boolean;
}) => {
  const syncTools = jest.fn().mockResolvedValue(isSynced);
  const module = await Test.createTestingModule({
    providers: [
      SyncMcpServerToolsJob,
      {
        provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
        useValue: {
          getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
            flatMcpServerMaps: mcpServer
              ? addFlatEntityToFlatEntityMapsOrThrow({
                  flatEntity: mcpServer,
                  flatEntityMaps: createEmptyFlatEntityMaps(),
                })
              : createEmptyFlatEntityMaps(),
          }),
        },
      },
      { provide: McpServerToolSyncService, useValue: { syncTools } },
    ],
  }).compile();

  return {
    syncTools,
    result: module.get(SyncMcpServerToolsJob).handle(JOB_DATA),
  };
};

describe('SyncMcpServerToolsJob', () => {
  it('should sync a never-synced server with the account of the member who connected', async () => {
    const { syncTools, result } = await runJob({ mcpServer: MCP_SERVER });

    await expect(result).resolves.toBeUndefined();
    expect(syncTools).toHaveBeenCalledWith({
      ...MCP_SERVER,
      userWorkspaceId: 'user-workspace-id',
    });
  });

  it.each([
    ['is gone', undefined],
    ['is inactive', { ...MCP_SERVER, isActive: false }],
    [
      'has synced since the job was queued',
      { ...MCP_SERVER, toolsSyncedAt: '2026-01-01T00:00:00.000Z' },
    ],
  ])('should not sync a server that %s', async (_case, mcpServer) => {
    const { syncTools, result } = await runJob({
      mcpServer: mcpServer as FlatMcpServer | undefined,
    });

    await expect(result).resolves.toBeUndefined();
    expect(syncTools).not.toHaveBeenCalled();
  });

  it('should fail when the sync fails, so the queue retries it', async () => {
    const { result } = await runJob({ mcpServer: MCP_SERVER, isSynced: false });

    await expect(result).rejects.toThrow('could not be synced');
  });
});
