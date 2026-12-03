import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AssignInboxThreadsToTheirOwnerCommand } from 'src/database/commands/upgrade-version-command/2-68/2-68-workspace-command-1796379744522-assign-inbox-threads-to-their-owner.command';
import { OfferChatUnsubscribeToAssigneeCommand } from 'src/database/commands/upgrade-version-command/2-68/2-68-workspace-command-1796379791278-offer-chat-unsubscribe-to-assignee.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    AssignInboxThreadsToTheirOwnerCommand,
    OfferChatUnsubscribeToAssigneeCommand,
  ],
})
export class V2_68_UpgradeVersionCommandModule {}
