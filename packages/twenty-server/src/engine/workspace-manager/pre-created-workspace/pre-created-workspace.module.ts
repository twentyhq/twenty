import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { UpgradeStatusModule } from 'src/engine/core-modules/upgrade/upgrade-status.module';
import { PreCreatedWorkspaceService } from 'src/engine/workspace-manager/pre-created-workspace/services/pre-created-workspace.service';

@Module({
  imports: [ApplicationModule, UpgradeStatusModule],
  providers: [PreCreatedWorkspaceService],
  exports: [PreCreatedWorkspaceService],
})
export class PreCreatedWorkspaceModule {}
