import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { ConversationTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/services/conversation-trigger-runner.service';
import { type RunConversationTriggerJobData } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/types/run-conversation-trigger-job-data.type';

@Processor(MessageQueue.aiQueue)
export class RunConversationTriggerJob {
  constructor(
    private readonly conversationTriggerRunnerService: ConversationTriggerRunnerService,
  ) {}

  @Process(RunConversationTriggerJob.name)
  async handle(data: RunConversationTriggerJobData): Promise<void> {
    await this.conversationTriggerRunnerService.run(data);
  }
}
