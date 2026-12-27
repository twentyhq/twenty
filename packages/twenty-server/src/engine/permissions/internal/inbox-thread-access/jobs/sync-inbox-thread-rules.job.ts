import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { InboxThreadRuleSyncService } from 'src/engine/permissions/inbox-thread-access/services/inbox-thread-rule-sync.service';
import { type SyncInboxThreadRulesJobData } from 'src/engine/permissions/internal/inbox-thread-access/types/sync-inbox-thread-rules-job-data.type';

@Processor(MessageQueue.accessGroupQueue)
export class SyncInboxThreadRulesJob {
  constructor(
    private readonly inboxThreadRuleSyncService: InboxThreadRuleSyncService,
  ) {}

  @Process(SyncInboxThreadRulesJob.name)
  async handle({ workspaceId }: SyncInboxThreadRulesJobData): Promise<void> {
    await this.inboxThreadRuleSyncService.syncWorkspace(workspaceId);
  }
}
