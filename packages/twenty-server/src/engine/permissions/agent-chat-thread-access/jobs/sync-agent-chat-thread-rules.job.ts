import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { AgentChatThreadRuleSyncService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-thread-rule-sync.service';
import { type SyncAgentChatThreadRulesJobData } from 'src/engine/permissions/agent-chat-thread-access/types/sync-agent-chat-thread-rules-job-data.type';

@Processor(MessageQueue.accessGroupQueue)
export class SyncAgentChatThreadRulesJob {
  constructor(
    private readonly agentChatThreadRuleSyncService: AgentChatThreadRuleSyncService,
  ) {}

  @Process(SyncAgentChatThreadRulesJob.name)
  async handle({
    workspaceId,
  }: SyncAgentChatThreadRulesJobData): Promise<void> {
    await this.agentChatThreadRuleSyncService.syncWorkspace(workspaceId);
  }
}
