import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { CONNECTED_ACCOUNT_CONNECTION_CHANGED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-connection-changed.constant';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatMcpServer } from 'src/engine/metadata-modules/flat-mcp-server/types/flat-mcp-server.type';
import { SYNC_MCP_SERVER_TOOLS_JOB_NAME } from 'src/engine/metadata-modules/mcp-server/jobs/sync-mcp-server-tools-job-name.constant';
import { McpServerToolSyncListener } from 'src/engine/metadata-modules/mcp-server/listeners/mcp-server-tool-sync.listener';
import { McpServerClientService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-client.service';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';

const WORKSPACE_ID = 'workspace-id';

const buildMcpServer = (overrides: Partial<FlatMcpServer>) =>
  ({
    id: 'docs-id',
    universalIdentifier: 'docs-universal-identifier',
    workspaceId: WORKSPACE_ID,
    url: 'https://docs.example.com/mcp',
    connectionProviderId: 'docs-provider-id',
    isActive: true,
    toolsSyncedAt: null,
    ...overrides,
  }) as FlatMcpServer;

const buildListener = async ({
  mcpServers = [],
  connectedAccounts = [],
  canCallerConnect = true,
}: {
  mcpServers?: FlatMcpServer[];
  connectedAccounts?: Partial<ConnectedAccountEntity>[];
  canCallerConnect?: boolean;
}) => {
  const add = jest.fn().mockResolvedValue(undefined);
  const find = jest.fn().mockResolvedValue(connectedAccounts);
  const module = await Test.createTestingModule({
    providers: [
      McpServerToolSyncListener,
      {
        provide: getQueueToken(MessageQueue.workspaceQueue),
        useValue: { add },
      },
      {
        provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
        useValue: {
          getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
            flatMcpServerMaps: mcpServers.reduce<FlatEntityMaps<FlatMcpServer>>(
              (flatEntityMaps, flatEntity) =>
                addFlatEntityToFlatEntityMapsOrThrow({
                  flatEntity,
                  flatEntityMaps,
                }),
              createEmptyFlatEntityMaps(),
            ),
          }),
        },
      },
      {
        provide: McpServerClientService,
        useValue: {
          canCallerConnect: jest.fn().mockResolvedValue(canCallerConnect),
        },
      },
      {
        provide: getRepositoryToken(ConnectedAccountEntity),
        useValue: { find },
      },
    ],
  }).compile();

  return { add, find, listener: module.get(McpServerToolSyncListener) };
};

const CREATED_BATCH = {
  workspaceId: WORKSPACE_ID,
  events: [{ type: 'created', metadataName: 'mcpServer', recordId: 'docs-id' }],
} as MetadataEventBatch<'mcpServer'>;

const CONNECTION_CHANGED_BATCH = {
  name: CONNECTED_ACCOUNT_CONNECTION_CHANGED_EVENT,
  workspaceId: WORKSPACE_ID,
  events: [
    { connectedAccountId: 'account-id', applicationId: 'application-id' },
  ],
};

describe('McpServerToolSyncListener', () => {
  it('should queue one deduplicated sync per created server that can be reached', async () => {
    const { add, listener } = await buildListener({
      mcpServers: [buildMcpServer({})],
    });

    await listener.handleCreatedMcpServers(CREATED_BATCH);

    expect(add).toHaveBeenCalledTimes(1);
    expect(add).toHaveBeenCalledWith(
      SYNC_MCP_SERVER_TOOLS_JOB_NAME,
      { workspaceId: WORKSPACE_ID, mcpServerId: 'docs-id' },
      expect.objectContaining({
        workspaceId: WORKSPACE_ID,
        deduplication: { id: 'mcp-server-tool-sync:workspace-id:docs-id' },
      }),
    );
  });

  it('should not queue a sync for a created server nobody has signed in to', async () => {
    const { add, listener } = await buildListener({
      mcpServers: [buildMcpServer({})],
      canCallerConnect: false,
    });

    await listener.handleCreatedMcpServers(CREATED_BATCH);

    expect(add).not.toHaveBeenCalled();
  });

  it('should queue a sync of the never-synced servers of the provider an account connected to', async () => {
    const { add, listener } = await buildListener({
      mcpServers: [
        buildMcpServer({}),
        buildMcpServer({
          id: 'synced-id',
          universalIdentifier: 'synced-universal-identifier',
          toolsSyncedAt: '2026-01-01T00:00:00.000Z',
        }),
        buildMcpServer({
          id: 'other-id',
          universalIdentifier: 'other-universal-identifier',
          connectionProviderId: 'other-provider-id',
        }),
      ],
      connectedAccounts: [
        {
          id: 'account-id',
          connectionProviderId: 'docs-provider-id',
          userWorkspaceId: 'user-workspace-id',
        },
      ],
    });

    await listener.handleConnectedAccountConnectionChanged(
      CONNECTION_CHANGED_BATCH,
    );

    expect(add).toHaveBeenCalledTimes(1);
    expect(add).toHaveBeenCalledWith(
      SYNC_MCP_SERVER_TOOLS_JOB_NAME,
      {
        workspaceId: WORKSPACE_ID,
        mcpServerId: 'docs-id',
        userWorkspaceId: 'user-workspace-id',
      },
      expect.objectContaining({
        deduplication: { id: 'mcp-server-tool-sync:workspace-id:docs-id' },
      }),
    );
  });

  it('should not read connected accounts when every server has synced', async () => {
    const { add, find, listener } = await buildListener({
      mcpServers: [
        buildMcpServer({ toolsSyncedAt: '2026-01-01T00:00:00.000Z' }),
      ],
    });

    await listener.handleConnectedAccountConnectionChanged(
      CONNECTION_CHANGED_BATCH,
    );

    expect(find).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });
});
