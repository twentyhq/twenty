import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { SyncAgentChatThreadRulesJob } from 'src/engine/permissions/agent-chat-thread-access/jobs/sync-agent-chat-thread-rules.job';
import { AgentChatThreadRuleSyncListener } from 'src/engine/permissions/agent-chat-thread-access/listeners/agent-chat-thread-rule-sync.listener';
import { AgentChatThreadRuleSyncService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-thread-rule-sync.service';
import { WorkspaceMemberIndividualRoleModule } from 'src/engine/permissions/workspace-member-individual-role/workspace-member-individual-role.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([WorkspaceEntity]),
    WorkspaceCacheModule,
    CacheLockModule,
    WorkspaceMemberIndividualRoleModule,
  ],
  providers: [
    AgentChatThreadRuleSyncService,
    AgentChatThreadRuleSyncListener,
    SyncAgentChatThreadRulesJob,
  ],
  exports: [AgentChatThreadRuleSyncService],
})
export class AgentChatThreadAccessModule {}
