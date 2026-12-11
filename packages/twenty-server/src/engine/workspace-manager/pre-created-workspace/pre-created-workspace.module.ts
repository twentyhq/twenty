import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { PreCreatedWorkspaceService } from 'src/engine/workspace-manager/pre-created-workspace/services/pre-created-workspace.service';

@Module({
  imports: [TypeOrmModule.forFeature([WorkspaceEntity])],
  providers: [PreCreatedWorkspaceService],
  exports: [PreCreatedWorkspaceService],
})
export class PreCreatedWorkspaceModule {}
