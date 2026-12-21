import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddInboxThreadImageFieldsCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797856742061-add-inbox-thread-image-fields.command';
import { PinNewChatOnInboxListsCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797593995803-pin-new-chat-on-inbox-lists.command';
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
  providers: [PinNewChatOnInboxListsCommand, AddInboxThreadImageFieldsCommand],
})
export class V2_75_UpgradeVersionCommandModule {}
