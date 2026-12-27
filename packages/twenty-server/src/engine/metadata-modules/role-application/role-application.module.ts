import { Module } from '@nestjs/common';

import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { RoleApplicationService } from 'src/engine/metadata-modules/role-application/role-application.service';

@Module({
  imports: [WorkspaceManyOrAllFlatEntityMapsCacheModule],
  providers: [RoleApplicationService],
  exports: [RoleApplicationService],
})
export class RoleApplicationModule {}
