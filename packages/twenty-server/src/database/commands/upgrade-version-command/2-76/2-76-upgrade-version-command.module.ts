import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddChangeRecordAvatarCommandMenuItemCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798103325833-add-change-record-avatar-command-menu-item.command';
import { AddInboxThreadAvatarCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798046416105-add-inbox-thread-avatar.command';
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
    AddInboxThreadAvatarCommand,
    AddChangeRecordAvatarCommandMenuItemCommand,
  ],
})
export class V2_76_UpgradeVersionCommandModule {}
