import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddChatRecordTargetsRelatedRecordPathCommand } from 'src/database/commands/upgrade-version-command/2-69/2-69-workspace-command-1796595464701-add-chat-record-targets-related-record-path.command';
import { HideChatShareOnRuleAccessCommand } from 'src/database/commands/upgrade-version-command/2-69/2-69-workspace-command-1796595146322-hide-chat-share-on-rule-access.command';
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
  providers: [AddChatRecordTargetsRelatedRecordPathCommand, HideChatShareOnRuleAccessCommand],
})
export class V2_69_UpgradeVersionCommandModule {}
