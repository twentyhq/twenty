import { isDefined } from 'twenty-shared/utils';

import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { SYNC_MCP_SERVER_TOOLS_JOB_NAME } from 'src/engine/metadata-modules/mcp-server/jobs/sync-mcp-server-tools-job-name.constant';
import { type SyncMcpServerToolsJobData } from 'src/engine/metadata-modules/mcp-server/jobs/sync-mcp-server-tools-job.types';
import { McpServerToolSyncService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-tool-sync.service';

@Processor(MessageQueue.workspaceQueue)
export class SyncMcpServerToolsJob {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly mcpServerToolSyncService: McpServerToolSyncService,
  ) {}

  @Process(SYNC_MCP_SERVER_TOOLS_JOB_NAME)
  async handle({
    workspaceId,
    mcpServerId,
    userWorkspaceId,
  }: SyncMcpServerToolsJobData): Promise<void> {
    const { flatMcpServerMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatMcpServerMaps'] },
      );
    const mcpServer = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: mcpServerId,
      flatEntityMaps: flatMcpServerMaps,
    });

    if (
      !isDefined(mcpServer) ||
      !mcpServer.isActive ||
      isDefined(mcpServer.toolsSyncedAt)
    ) {
      return;
    }

    const isSynced = await this.mcpServerToolSyncService.syncTools({
      ...mcpServer,
      userWorkspaceId,
    });

    if (!isSynced) {
      throw new Error(
        `Tools of MCP server ${mcpServerId} in workspace ${workspaceId} could not be synced`,
      );
    }
  }
}
