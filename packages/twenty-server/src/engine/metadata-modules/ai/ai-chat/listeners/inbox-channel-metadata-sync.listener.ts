import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { InboxChannelMetadataService } from 'src/engine/metadata-modules/inbox-channel/services/inbox-channel-metadata.service';
import { INBOX_CHANNEL_GRANTS_REWRITE_JOB_OPTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-grants-rewrite-job-options.constant';
import { MOVE_DELETED_INBOX_CHANNEL_THREADS_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/move-deleted-inbox-channel-threads-job-name.constant';
import { type MoveDeletedInboxChannelThreadsJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/move-deleted-inbox-channel-threads-job.types';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';

// Owns the side effects of channel migrations, including application syncs and uninstalls
@Injectable()
export class InboxChannelMetadataSyncListener {
  constructor(
    private readonly channelMetadataService: InboxChannelMetadataService,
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
    await this.workspaceQueueService.add<MoveDeletedInboxChannelThreadsJobData>(
      MOVE_DELETED_INBOX_CHANNEL_THREADS_JOB_NAME,
      { workspaceId, channelIds: events.map(({ recordId }) => recordId) },
      {
        ...INBOX_CHANNEL_GRANTS_REWRITE_JOB_OPTIONS,
        workspaceId,
        isWorkspaceJob: true,
      },
    );
  }
}
