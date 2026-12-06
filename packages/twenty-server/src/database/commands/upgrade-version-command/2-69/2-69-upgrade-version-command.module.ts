import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { ReachChatThreadsThroughParticipantRulesCommand } from 'src/database/commands/upgrade-version-command/2-69/2-69-workspace-command-1796493299295-reach-chat-threads-through-participant-rules.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { AgentChatThreadAccessModule } from 'src/engine/permissions/agent-chat-thread-access/agent-chat-thread-access.module';
import { ChannelVisibilityModule } from 'src/engine/permissions/channel-visibility/channel-visibility.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    AgentChatThreadAccessModule,
    ChannelVisibilityModule,
    PermissionsModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [ReachChatThreadsThroughParticipantRulesCommand],
})
export class V2_69_UpgradeVersionCommandModule {}
