import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { CONTINUE_INBOX_THREAD_BULK_ACTION_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/continue-inbox-thread-bulk-action-job-name.constant';
import { InboxThreadBulkActionService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-bulk-action.service';
import { type ContinueInboxThreadBulkActionJobData } from 'src/engine/metadata-modules/ai/ai-chat/types/continue-inbox-thread-bulk-action-job-data.type';

@Processor(MessageQueue.workspaceQueue)
export class ContinueInboxThreadBulkActionJob {
  constructor(
    private readonly bulkActionService: InboxThreadBulkActionService,
  ) {}

  @Process(CONTINUE_INBOX_THREAD_BULK_ACTION_JOB_NAME)
  async handle(data: ContinueInboxThreadBulkActionJobData): Promise<void> {
    await this.bulkActionService.continueOrThrow(data);
  }
}
