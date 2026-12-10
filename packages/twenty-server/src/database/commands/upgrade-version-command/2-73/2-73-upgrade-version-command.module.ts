import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { OfferChatUnsubscribeToAssigneeCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1796918284521-offer-chat-unsubscribe-to-assignee.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [OfferChatUnsubscribeToAssigneeCommand],
})
export class V2_73_UpgradeVersionCommandModule {}
