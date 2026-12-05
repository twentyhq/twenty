import { Injectable } from '@nestjs/common';

import { isNonEmptyArray } from 'twenty-shared/utils';

import { ChannelVisibilityRuleSyncSchedulerService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync-scheduler.service';
import { ChannelVisibilityRuleSyncService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync.service';
import { RecordAccessGroupWriteService } from 'src/engine/permissions/record-access-group-write.service';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { findAgentChatFlatObjectMetadata } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-agent-chat-flat-object-metadata.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

// Chats are reached through rules on each member's individual role: their
// participants and the channels their roles open
@Injectable()
export class AgentChatThreadAccessService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly channelVisibilityRuleSyncSchedulerService: ChannelVisibilityRuleSyncSchedulerService,
    private readonly channelVisibilityRuleSyncService: ChannelVisibilityRuleSyncService,
    private readonly recordAccessGroupWriteService: RecordAccessGroupWriteService,
  ) {}

  async scheduleChannelAccessSync(workspaceId: string): Promise<void> {
    await this.channelVisibilityRuleSyncSchedulerService.scheduleSync(
      workspaceId,
    );
  }

  async syncChannelAccess(workspaceId: string): Promise<void> {
    await this.channelVisibilityRuleSyncService
      .syncWorkspace(workspaceId)
      .catch(async (error: unknown) => {
        await this.scheduleChannelAccessSync(workspaceId);

        throw error;
      });
  }

  // For participant and channel writes made outside the ORM
  async recomputeThreadsAccess({
    workspaceId,
    threadIds,
    transactionScope,
  }: {
    workspaceId: string;
    threadIds: string[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<void> {
    if (!isNonEmptyArray(threadIds)) {
      return;
    }

    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);
    const threadObjectMetadata = findAgentChatFlatObjectMetadata(
      flatObjectMetadataMaps,
      'agentChatThread',
    );

    if (!threadObjectMetadata) {
      return;
    }

    await this.recordAccessGroupWriteService.recomputeRecords({
      workspaceId,
      objectMetadataId: threadObjectMetadata.id,
      recordIds: [...new Set(threadIds)],
      transactionScope,
    });
  }
}
