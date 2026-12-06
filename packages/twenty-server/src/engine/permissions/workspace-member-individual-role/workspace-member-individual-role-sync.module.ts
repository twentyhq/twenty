import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { AgentChatThreadRulesService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-thread-rules.service';
import { ChannelVisibilityRulesService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rules.service';
import { SyncWorkspaceMemberIndividualRolesJob } from 'src/engine/permissions/workspace-member-individual-role/jobs/sync-workspace-member-individual-roles.job';
import { WorkspaceMemberIndividualRoleSyncListener } from 'src/engine/permissions/workspace-member-individual-role/listeners/workspace-member-individual-role-sync.listener';
import { WorkspaceMemberIndividualRoleSyncSchedulerService } from 'src/engine/permissions/workspace-member-individual-role/services/workspace-member-individual-role-sync-scheduler.service';
import { WorkspaceMemberIndividualRoleSyncService } from 'src/engine/permissions/workspace-member-individual-role/services/workspace-member-individual-role-sync.service';
import { WorkspaceMemberIndividualRoleModule } from 'src/engine/permissions/workspace-member-individual-role/workspace-member-individual-role.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MessageChannelEntity,
      CalendarChannelEntity,
      WorkspaceEntity,
    ]),
    WorkspaceCacheModule,
    CacheLockModule,
    WorkspaceMemberIndividualRoleModule,
  ],
  providers: [
    ChannelVisibilityRulesService,
    AgentChatThreadRulesService,
    WorkspaceMemberIndividualRoleSyncService,
    WorkspaceMemberIndividualRoleSyncSchedulerService,
    WorkspaceMemberIndividualRoleSyncListener,
    SyncWorkspaceMemberIndividualRolesJob,
  ],
  exports: [
    WorkspaceMemberIndividualRoleSyncService,
    WorkspaceMemberIndividualRoleSyncSchedulerService,
  ],
})
export class WorkspaceMemberIndividualRoleSyncModule {}
