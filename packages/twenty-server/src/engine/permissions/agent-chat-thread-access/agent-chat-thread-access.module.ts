import { Module } from '@nestjs/common';

import { AgentChatThreadAccessSyncListener } from 'src/engine/permissions/agent-chat-thread-access/listeners/agent-chat-thread-access-sync.listener';
import { WorkspaceMemberIndividualRoleSyncModule } from 'src/engine/permissions/workspace-member-individual-role/workspace-member-individual-role-sync.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [WorkspaceMemberIndividualRoleSyncModule, WorkspaceCacheModule],
  providers: [AgentChatThreadAccessSyncListener],
})
export class AgentChatThreadAccessModule {}
