import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { SyncInboxThreadRulesJob } from 'src/engine/permissions/internal/inbox-thread-access/jobs/sync-inbox-thread-rules.job';
import { type SyncInboxThreadRulesJobData } from 'src/engine/permissions/internal/inbox-thread-access/types/sync-inbox-thread-rules-job-data.type';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';

@Injectable()
export class InboxThreadRuleSyncListener {
  constructor(
    @InjectMessageQueue(MessageQueue.accessGroupQueue)
    private readonly messageQueueService: MessageQueueService,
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
    await this.messageQueueService.add<SyncInboxThreadRulesJobData>(
      SyncInboxThreadRulesJob.name,
      { workspaceId },
      {
        isWorkspaceJob: true,
        workspaceId,
        retryLimit: 3,
        deduplication: {
          id: `inbox-thread-rule-sync:${workspaceId}`,
          keepLastIfActive: true,
        },
      },
    );
  }
}
