import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { SyncAgentChatThreadRulesJob } from 'src/engine/permissions/agent-chat-thread-access/jobs/sync-agent-chat-thread-rules.job';
import { type SyncAgentChatThreadRulesJobData } from 'src/engine/permissions/agent-chat-thread-access/types/sync-agent-chat-thread-rules-job-data.type';
import { isAgentChatRuleAccessEnabled } from 'src/engine/permissions/agent-chat-thread-access/utils/is-agent-chat-rule-access-enabled.util';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';

@Injectable()
export class AgentChatThreadRuleSyncListener {
  constructor(
    @InjectMessageQueue(MessageQueue.accessGroupQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.CREATED)
  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.DELETED)
  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.DESTROYED)
  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.RESTORED)
  @OnEvent('metadata.roleTarget.created')
  @OnEvent('metadata.roleTarget.updated')
  @OnEvent('metadata.roleTarget.deleted')
  @OnEvent('metadata.role.updated')
  @OnEvent('metadata.role.deleted')
  @OnEvent('metadata.rolePermissionFlag.created')
  @OnEvent('metadata.rolePermissionFlag.updated')
  @OnEvent('metadata.rolePermissionFlag.deleted')
  @OnEvent('metadata.agentChatChannel.created')
  @OnEvent('metadata.agentChatChannel.deleted')
  @OnEvent('metadata.agentChatChannelRole.created')
  @OnEvent('metadata.agentChatChannelRole.updated')
  @OnEvent('metadata.agentChatChannelRole.deleted')
  async handleChatAccessChanged({
    workspaceId,
  }: Pick<MetadataEventBatch, 'workspaceId'>): Promise<void> {
    const { featureFlagsMap } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['featureFlagsMap'],
    );

    if (isAgentChatRuleAccessEnabled({ featureFlagsMap })) {
      await this.messageQueueService.add<SyncAgentChatThreadRulesJobData>(
        SyncAgentChatThreadRulesJob.name,
        { workspaceId },
        { isWorkspaceJob: true, workspaceId, retryLimit: 3 },
      );
    }
  }
}
