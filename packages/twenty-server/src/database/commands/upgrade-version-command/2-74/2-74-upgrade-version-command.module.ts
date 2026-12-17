import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { RequireCallDirectionAndParticipantRoleCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1797500379561-require-call-direction-and-participant-role.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [RequireCallDirectionAndParticipantRoleCommand],
})
export class V2_74_UpgradeVersionCommandModule {}
