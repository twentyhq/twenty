import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddMessageIsEditedCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1797455735148-add-message-is-edited.command';
import { AddInboxAssignmentViewsCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1797502389917-add-inbox-assignment-views.command';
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
  providers: [AddMessageIsEditedCommand, AddInboxAssignmentViewsCommand],
})
export class V2_74_UpgradeVersionCommandModule {}
