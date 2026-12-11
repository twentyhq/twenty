import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UpgradeStatusModule } from 'src/engine/core-modules/upgrade/upgrade-status.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { PreCreatedWorkspaceService } from 'src/engine/workspace-manager/pre-created-workspace/services/pre-created-workspace.service';

@Module({
  imports: [TypeOrmModule.forFeature([WorkspaceEntity]), UpgradeStatusModule],
  providers: [PreCreatedWorkspaceService],
  exports: [PreCreatedWorkspaceService],
})
export class PreCreatedWorkspaceModule {}
