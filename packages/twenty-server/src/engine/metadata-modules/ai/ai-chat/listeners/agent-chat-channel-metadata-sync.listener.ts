import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { AgentChatChannelMetadataService } from 'src/engine/metadata-modules/agent-chat-channel/services/agent-chat-channel-metadata.service';
import { AGENT_CHAT_CHANNEL_GRANTS_REWRITE_JOB_OPTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-channel-grants-rewrite-job-options.constant';
import { MOVE_DELETED_AGENT_CHAT_CHANNEL_THREADS_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/move-deleted-agent-chat-channel-threads-job-name.constant';
import { type MoveDeletedAgentChatChannelThreadsJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/move-deleted-agent-chat-channel-threads-job.types';
import { AgentChatThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-access.service';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';

// Owns the side effects of channel migrations, including application syncs and uninstalls
@Injectable()
export class AgentChatChannelMetadataSyncListener {
  constructor(
    private readonly channelMetadataService: AgentChatChannelMetadataService,
    private readonly threadAccessService: AgentChatThreadAccessService,
    @InjectMessageQueue(MessageQueue.workspaceQueue)
    private readonly workspaceQueueService: MessageQueueService,
  ) {}

  @OnEvent('metadata.agentChatChannel.created')
  async handleCreatedChannels({
    workspaceId,
  }: MetadataEventBatch<'agentChatChannel'>): Promise<void> {
    await this.channelMetadataService.ensureChannelViewsExist(workspaceId);
    await this.threadAccessService.scheduleChannelAccessSync(workspaceId);
  }

  @OnEvent('metadata.agentChatChannel.deleted')
  async handleDeletedChannels({
    workspaceId,
    events,
  }: MetadataEventBatch<'agentChatChannel'>): Promise<void> {
    // The channel is already gone, so a failed move must be retried
    await this.workspaceQueueService.add<MoveDeletedAgentChatChannelThreadsJobData>(
      MOVE_DELETED_AGENT_CHAT_CHANNEL_THREADS_JOB_NAME,
      { workspaceId, channelIds: events.map(({ recordId }) => recordId) },
      {
        ...AGENT_CHAT_CHANNEL_GRANTS_REWRITE_JOB_OPTIONS,
        workspaceId,
        isWorkspaceJob: true,
      },
    );
    await this.threadAccessService.scheduleChannelAccessSync(workspaceId);
  }

  @OnEvent('metadata.agentChatChannelRole.created')
  async handleCreatedChannelRoles(
    batch: MetadataEventBatch<'agentChatChannelRole'>,
  ): Promise<void> {
    await this.syncChannelAccess(batch);
  }

  @OnEvent('metadata.agentChatChannelRole.updated')
  async handleUpdatedChannelRoles(
    batch: MetadataEventBatch<'agentChatChannelRole'>,
  ): Promise<void> {
    await this.syncChannelAccess(batch);
  }

  @OnEvent('metadata.agentChatChannelRole.deleted')
  async handleDeletedChannelRoles(
    batch: MetadataEventBatch<'agentChatChannelRole'>,
  ): Promise<void> {
    await this.syncChannelAccess(batch);
  }

  private async syncChannelAccess({
    workspaceId,
  }: MetadataEventBatch<'agentChatChannelRole'>): Promise<void> {
    await this.threadAccessService.scheduleChannelAccessSync(workspaceId);
  }
}
