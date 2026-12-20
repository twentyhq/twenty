import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { LinkParticipantsToWorkspaceMemberHandlesCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797774123567-link-participants-to-workspace-member-handles.command';
import { PinNewChatOnInboxListsCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797593995803-pin-new-chat-on-inbox-lists.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    LinkParticipantsToWorkspaceMemberHandlesCommand,
    PinNewChatOnInboxListsCommand,
  ],
})
export class V2_75_UpgradeVersionCommandModule {}
