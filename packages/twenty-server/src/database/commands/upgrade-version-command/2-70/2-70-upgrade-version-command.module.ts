import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { HideChatShareOnRuleAccessCommand } from 'src/database/commands/upgrade-version-command/2-70/2-70-workspace-command-1796638841111-hide-chat-share-on-rule-access.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [HideChatShareOnRuleAccessCommand],
})
export class V2_70_UpgradeVersionCommandModule {}
