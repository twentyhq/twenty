import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MOVE_DELETED_INBOX_CHANNEL_THREADS_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/move-deleted-inbox-channel-threads-job-name.constant';
import { type MoveDeletedInboxChannelThreadsJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/move-deleted-inbox-channel-threads-job.types';
import { InboxChannelService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel.service';

@Processor(MessageQueue.workspaceQueue)
export class MoveDeletedInboxChannelThreadsJob {
  constructor(private readonly channelService: InboxChannelService) {}

  @Process(MOVE_DELETED_INBOX_CHANNEL_THREADS_JOB_NAME)
  async handle({
    workspaceId,
    channelIds,
  }: MoveDeletedInboxChannelThreadsJobData): Promise<void> {
    await this.channelService.moveThreadsOfDeletedChannelsToGeneral({
      workspaceId,
      channelIds,
    });
  }
}
