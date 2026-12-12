import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddChatUnreadMessageCountCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1796917335000-add-chat-unread-message-count.command';
import { OfferChatUnsubscribeToAssigneeCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1796918284521-offer-chat-unsubscribe-to-assignee.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    AddChatUnreadMessageCountCommand,
    OfferChatUnsubscribeToAssigneeCommand,
  ],
})
export class V2_73_UpgradeVersionCommandModule {}
