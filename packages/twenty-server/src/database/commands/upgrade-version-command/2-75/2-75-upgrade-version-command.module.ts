import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddCallTimelineActivityTypeCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797867735437-add-call-timeline-activity-type.command';
import { PinNewChatOnInboxListsCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797593995803-pin-new-chat-on-inbox-lists.command';
import { BackfillWorkflowRunAsCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1798029452920-backfill-workflow-run-as.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { RoleTargetModule } from 'src/engine/metadata-modules/role-target/role-target.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    RoleTargetModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    PinNewChatOnInboxListsCommand,
    AddCallTimelineActivityTypeCommand,
    BackfillWorkflowRunAsCommand,
  ],
})
export class V2_75_UpgradeVersionCommandModule {}
