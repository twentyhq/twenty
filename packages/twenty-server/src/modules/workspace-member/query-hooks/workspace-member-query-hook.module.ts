import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { UserWorkspaceSuccessorTransferModule } from 'src/engine/core-modules/user-workspace/user-workspace-successor-transfer.module';
import { InboxChannelThreadDetachModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-channel-thread-detach.module';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';
import { WorkspaceMemberCreateManyPreQueryHook } from 'src/modules/workspace-member/query-hooks/workspace-member-create-many.pre-query.hook';
import { WorkspaceMemberCreateOnePreQueryHook } from 'src/modules/workspace-member/query-hooks/workspace-member-create-one.pre-query.hook';
import { WorkspaceMemberDeleteManyPreQueryHook } from 'src/modules/workspace-member/query-hooks/workspace-member-delete-many.pre-query.hook';
import { WorkspaceMemberDeleteOnePostQueryHook } from 'src/modules/workspace-member/query-hooks/workspace-member-delete-one.post-query.hook';
import { WorkspaceMemberDeleteOnePreQueryHook } from 'src/modules/workspace-member/query-hooks/workspace-member-delete-one.pre-query.hook';
import { WorkspaceMemberDestroyManyPreQueryHook } from 'src/modules/workspace-member/query-hooks/workspace-member-destroy-many.pre-query.hook';
import { WorkspaceMemberDestroyOnePreQueryHook } from 'src/modules/workspace-member/query-hooks/workspace-member-destroy-one.pre-query.hook';
import { WorkspaceMemberRestoreManyPreQueryHook } from 'src/modules/workspace-member/query-hooks/workspace-member-restore-many.pre-query.hook';
import { WorkspaceMemberRestoreOnePreQueryHook } from 'src/modules/workspace-member/query-hooks/workspace-member-restore-one.pre-query.hook';
import { WorkspaceMemberUpdateManyPreQueryHook } from 'src/modules/workspace-member/query-hooks/workspace-member-update-many.pre-query.hook';
import { WorkspaceMemberUpdateOnePreQueryHook } from 'src/modules/workspace-member/query-hooks/workspace-member-update-one.pre-query.hook';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  providers: [
    WorkspaceMemberCreateOnePreQueryHook,
    WorkspaceMemberCreateManyPreQueryHook,
    WorkspaceMemberDeleteOnePreQueryHook,
    WorkspaceMemberDeleteOnePostQueryHook,
    WorkspaceMemberDeleteManyPreQueryHook,
    WorkspaceMemberDestroyOnePreQueryHook,
    WorkspaceMemberDestroyManyPreQueryHook,
    WorkspaceMemberRestoreOnePreQueryHook,
    WorkspaceMemberRestoreManyPreQueryHook,
    WorkspaceMemberUpdateManyPreQueryHook,
    WorkspaceMemberUpdateOnePreQueryHook,
  ],
  imports: [
    UserWorkspaceModule,
    UserWorkspaceSuccessorTransferModule,
    AgentHistoryModule,
    InboxChannelThreadDetachModule,
    WorkspaceCacheModule,
    TypeOrmModule.forFeature([UserWorkspaceEntity]),
  ],
})
export class WorkspaceMemberQueryHookModule {}
