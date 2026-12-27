import { AGENT_HISTORY_OBJECT_NAMES } from 'src/engine/metadata-modules/ai/ai-history/constants/agent-history-object-names.constant';
import { Module } from '@nestjs/common';
import { FileUrlModule } from 'src/engine/core-modules/file/file-url/file-url.module';
import { AgentConversationReaderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-reader.service';
import { AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { AgentHistoryTransactionService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-transaction.service';
import { AgentTurnRunIdFenceService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-run-id-fence.service';
import { AgentTurnRecorderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-recorder.service';
import { AgentHistoryWorkspaceStorageService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-workspace-storage.service';
import { InboxChannelThreadDetachService } from 'src/engine/metadata-modules/ai/ai-history/services/inbox-channel-thread-detach.service';
import { InboxThreadRecordIdentifierService } from 'src/engine/metadata-modules/ai/ai-history/services/inbox-thread-record-identifier.service';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { getAgentHistoryRepositoryToken } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

const REPOSITORY_PROVIDERS = AGENT_HISTORY_OBJECT_NAMES.map((objectName) => ({
  provide: getAgentHistoryRepositoryToken(objectName),
  useFactory: (
    storageService: AgentHistoryWorkspaceStorageService,
    workspaceOrmManager: WorkspaceOrmManager,
  ) =>
    new AgentHistoryRepository(objectName, storageService, workspaceOrmManager),
  inject: [AgentHistoryWorkspaceStorageService, WorkspaceOrmManager],
}));

@Module({
  imports: [FileUrlModule, WorkspaceCacheModule],
  providers: [
    AgentHistoryWorkspaceStorageService,
    AgentHistoryTransactionService,
    AgentConversationReaderService,
    AgentConversationWriterService,
    AgentTurnRecorderService,
    AgentTurnRunIdFenceService,
    InboxChannelThreadDetachService,
    InboxThreadRecordIdentifierService,
    ...REPOSITORY_PROVIDERS,
  ],
  exports: [
    AgentHistoryWorkspaceStorageService,
    AgentConversationReaderService,
    AgentConversationWriterService,
    AgentTurnRecorderService,
    AgentTurnRunIdFenceService,
    InboxChannelThreadDetachService,
    InboxThreadRecordIdentifierService,
    ...REPOSITORY_PROVIDERS,
  ],
})
export class AgentHistoryModule {}
