import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In, IsNull, Repository } from 'typeorm';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { CONNECTED_ACCOUNT_CONNECTION_CHANGED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-connection-changed.constant';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type ConnectedAccountConnectionChangedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-connection-changed.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { SYNC_MCP_SERVER_TOOLS_JOB_NAME } from 'src/engine/metadata-modules/mcp-server/jobs/sync-mcp-server-tools-job-name.constant';
import { type SyncMcpServerToolsJobData } from 'src/engine/metadata-modules/mcp-server/jobs/sync-mcp-server-tools-job.types';
import { McpServerClientService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-client.service';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { OnCustomBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-custom-batch-event.decorator';
import { CustomWorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/custom-workspace-batch-event.type';

const SYNC_RETRY_BACKOFF_INITIAL_DELAY_MS = 30_000;

@Injectable()
export class McpServerToolSyncListener {
  constructor(
    @InjectMessageQueue(MessageQueue.workspaceQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly mcpServerClientService: McpServerClientService,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
  ) {}

  // A server an application brings goes through no mutation, so nothing else syncs it
  @OnEvent('metadata.mcpServer.created')
  async handleCreatedMcpServers({
    workspaceId,
    events,
  }: MetadataEventBatch<'mcpServer'>): Promise<void> {
    const { flatMcpServerMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatMcpServerMaps'] },
      );

    for (const { recordId } of events) {
      const mcpServer = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: recordId,
        flatEntityMaps: flatMcpServerMaps,
      });

      if (
        isDefined(mcpServer) &&
        (await this.mcpServerClientService.canCallerConnect(mcpServer))
      ) {
        await this.enqueueToolSync({ workspaceId, mcpServerId: recordId });
      }
    }
  }

  @OnCustomBatchEvent(CONNECTED_ACCOUNT_CONNECTION_CHANGED_EVENT)
  async handleConnectedAccountConnectionChanged({
    workspaceId,
    events,
  }: CustomWorkspaceEventBatch<ConnectedAccountConnectionChangedEvent>): Promise<void> {
    if (!isDefined(workspaceId)) {
      return;
    }

    const { flatMcpServerMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatMcpServerMaps'] },
      );
    const neverSyncedMcpServers = Object.values(
      flatMcpServerMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        ({ isActive, toolsSyncedAt, connectionProviderId }) =>
          isActive &&
          !isDefined(toolsSyncedAt) &&
          isDefined(connectionProviderId),
      );

    if (!isNonEmptyArray(neverSyncedMcpServers)) {
      return;
    }

    const connectedAccounts = await this.connectedAccountRepository.find({
      where: {
        id: In(events.map(({ connectedAccountId }) => connectedAccountId)),
        workspaceId,
        connectionProviderId: In(
          neverSyncedMcpServers.map(
            ({ connectionProviderId }) => connectionProviderId,
          ),
        ),
        archivedAt: IsNull(),
        authFailedAt: IsNull(),
      },
      select: { id: true, connectionProviderId: true, userWorkspaceId: true },
    });

    for (const { connectionProviderId, userWorkspaceId } of connectedAccounts) {
      for (const mcpServer of neverSyncedMcpServers) {
        if (mcpServer.connectionProviderId === connectionProviderId) {
          // A user-scoped account only opens the server for the member who connected it
          await this.enqueueToolSync({
            workspaceId,
            mcpServerId: mcpServer.id,
            userWorkspaceId,
          });
        }
      }
    }
  }

  private async enqueueToolSync(
    jobData: SyncMcpServerToolsJobData,
  ): Promise<void> {
    const { workspaceId, mcpServerId } = jobData;

    await this.messageQueueService.add<SyncMcpServerToolsJobData>(
      SYNC_MCP_SERVER_TOOLS_JOB_NAME,
      jobData,
      {
        isWorkspaceJob: true,
        workspaceId,
        retryLimit: 3,
        backoff: {
          strategy: 'exponential',
          initialDelayMilliseconds: SYNC_RETRY_BACKOFF_INITIAL_DELAY_MS,
        },
        deduplication: {
          id: `mcp-server-tool-sync:${workspaceId}:${mcpServerId}`,
        },
      },
    );
  }
}
