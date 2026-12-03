import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { AgentChatChannelMetadataService } from 'src/engine/metadata-modules/agent-chat-channel/services/agent-chat-channel-metadata.service';
import { AGENT_CHAT_CHANNEL_GRANTS_REWRITE_JOB_OPTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-channel-grants-rewrite-job-options.constant';
import { MOVE_DELETED_AGENT_CHAT_CHANNEL_THREADS_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/move-deleted-agent-chat-channel-threads-job-name.constant';
import { type MoveDeletedAgentChatChannelThreadsJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/move-deleted-agent-chat-channel-threads-job.types';
import { AgentChatChannelGrantService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel-grant.service';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

const getChannelIds = (event: MetadataEvent): string[] =>
  [
    'before' in event.properties ? event.properties.before : undefined,
    'after' in event.properties ? event.properties.after : undefined,
  ].flatMap((channelRole) =>
    isDefined(channelRole) &&
    'channelId' in channelRole &&
    isString(channelRole.channelId)
      ? [channelRole.channelId]
      : [],
  );

// Owns the side effects of channel migrations, including application syncs and uninstalls
@Injectable()
export class AgentChatChannelMetadataSyncListener {
  constructor(
    private readonly channelMetadataService: AgentChatChannelMetadataService,
    private readonly channelGrantService: AgentChatChannelGrantService,
    @InjectMessageQueue(MessageQueue.workspaceQueue)
    private readonly workspaceQueueService: MessageQueueService,
  ) {}

  @OnEvent('metadata.agentChatChannel.created')
  async handleCreatedChannels({
    workspaceId,
  }: MetadataEventBatch<'agentChatChannel'>): Promise<void> {
    await this.channelMetadataService.ensureChannelViewsExist(workspaceId);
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
  }

  @OnEvent('metadata.agentChatChannelRole.created')
  async handleCreatedChannelRoles(
    batch: MetadataEventBatch<'agentChatChannelRole'>,
  ): Promise<void> {
    await this.rewriteChannelGrants(batch);
  }

  @OnEvent('metadata.agentChatChannelRole.updated')
  async handleUpdatedChannelRoles(
    batch: MetadataEventBatch<'agentChatChannelRole'>,
  ): Promise<void> {
    await this.rewriteChannelGrants(batch);
  }

  @OnEvent('metadata.agentChatChannelRole.deleted')
  async handleDeletedChannelRoles(
    batch: MetadataEventBatch<'agentChatChannelRole'>,
  ): Promise<void> {
    await this.rewriteChannelGrants(batch);
  }

  private async rewriteChannelGrants({
    workspaceId,
    events,
  }: MetadataEventBatch<'agentChatChannelRole'>): Promise<void> {
    const channelIds = new Set(events.flatMap(getChannelIds));

    for (const channelId of channelIds) {
      await this.channelGrantService.enqueueChannelGrantsRewrite({
        workspaceId,
        channelId,
      });
    }
  }
}
