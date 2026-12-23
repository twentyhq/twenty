import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
<<<<<<< HEAD
import { BackfillWorkflowRunAsCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798051963137-backfill-workflow-run-as.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { RoleTargetModule } from 'src/engine/metadata-modules/role-target/role-target.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
=======
import { AddInboxThreadAvatarCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798046416105-add-inbox-thread-avatar.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';
>>>>>>> fix-role

@Module({
  imports: [
    ApplicationModule,
<<<<<<< HEAD
    RoleTargetModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
  ],
  providers: [BackfillWorkflowRunAsCommand],
=======
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [AddInboxThreadAvatarCommand],
>>>>>>> fix-role
})
export class V2_76_UpgradeVersionCommandModule {}
