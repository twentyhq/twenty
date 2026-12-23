import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { BackfillWorkflowRunAsCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798029452920-backfill-workflow-run-as.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { RoleTargetModule } from 'src/engine/metadata-modules/role-target/role-target.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    ApplicationModule,
    RoleTargetModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
  ],
  providers: [BackfillWorkflowRunAsCommand],
})
export class V2_76_UpgradeVersionCommandModule {}
