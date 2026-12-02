import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AssignInboxThreadsToTheirOwnerCommand } from 'src/database/commands/upgrade-version-command/2-68/2-68-workspace-command-1796379744522-assign-inbox-threads-to-their-owner.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [WorkspaceCacheModule, WorkspaceIteratorModule],
  providers: [AssignInboxThreadsToTheirOwnerCommand],
})
export class V2_68_UpgradeVersionCommandModule {}
