import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MOVE_DELETED_AGENT_CHAT_CHANNEL_THREADS_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/move-deleted-agent-chat-channel-threads-job-name.constant';
import { type MoveDeletedAgentChatChannelThreadsJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/move-deleted-agent-chat-channel-threads-job.types';
import { AgentChatChannelService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel.service';

@Processor(MessageQueue.workspaceQueue)
export class MoveDeletedAgentChatChannelThreadsJob {
  constructor(private readonly channelService: AgentChatChannelService) {}

  @Process(MOVE_DELETED_AGENT_CHAT_CHANNEL_THREADS_JOB_NAME)
  async handle({
    workspaceId,
    channelIds,
  }: MoveDeletedAgentChatChannelThreadsJobData): Promise<void> {
    await this.channelService.moveThreadsOfDeletedChannelsToGeneral({
      workspaceId,
      channelIds,
    });
  }
}
