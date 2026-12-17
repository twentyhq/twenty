import { Scope } from '@nestjs/common';

import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { FLUSH_QUEUED_INBOX_MESSAGES_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/flush-queued-inbox-messages-job-name.constant';
import { type FlushQueuedInboxMessagesJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/flush-queued-inbox-messages-job.types';
import { InboxStreamingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-streaming.service';

// messages sent while a run held the conversation are sent once it lets go
@Processor({ queueName: MessageQueue.aiStreamQueue, scope: Scope.REQUEST })
export class FlushQueuedInboxMessagesJob {
  constructor(private readonly inboxStreamingService: InboxStreamingService) {}

  @Process(FLUSH_QUEUED_INBOX_MESSAGES_JOB_NAME)
  async handle(data: FlushQueuedInboxMessagesJobData): Promise<void> {
    await this.inboxStreamingService.flushNextQueuedMessage(data);
  }
}
