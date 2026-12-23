import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { WorkspaceFlatRoleTargetByApplicationIdMapCacheService } from 'src/engine/metadata-modules/role-target/services/workspace-flat-role-target-by-application-id-map-cache.service';
import { WorkspaceRoleIdsByTargetCacheService } from 'src/engine/metadata-modules/role-target/services/workspace-role-ids-by-target-cache.service';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

import { RoleTargetService } from './services/role-target.service';

@Module({
  imports: [
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    WorkspaceMigrationModule,
    ApplicationModule,
  ],
  providers: [
    RoleTargetService,
    WorkspaceRoleIdsByTargetCacheService,
    WorkspaceFlatRoleTargetByApplicationIdMapCacheService,
  ],
  exports: [RoleTargetService],
})
export class RoleTargetModule {}
