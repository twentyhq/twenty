import { SYNC_INBOX_THREAD_RULES_JOB_NAME } from 'src/engine/permissions/inbox-thread-access/jobs/sync-inbox-thread-rules-job-name.constant';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { InboxThreadRuleSyncService } from 'src/engine/permissions/inbox-thread-access/services/inbox-thread-rule-sync.service';
import { type SyncInboxThreadRulesJobData } from 'src/engine/permissions/inbox-thread-access/types/sync-inbox-thread-rules-job-data.type';

@Processor(MessageQueue.accessGroupQueue)
export class SyncInboxThreadRulesJob {
  constructor(
    private readonly inboxThreadRuleSyncService: InboxThreadRuleSyncService,
  ) {}

  @Process(SYNC_INBOX_THREAD_RULES_JOB_NAME)
  async handle({ workspaceId }: SyncInboxThreadRulesJobData): Promise<void> {
    await this.inboxThreadRuleSyncService.syncWorkspace(workspaceId);
  }
}
