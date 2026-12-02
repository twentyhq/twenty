import { Module } from '@nestjs/common';

import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { CallerVisibleFlatEntityMapsService } from 'src/engine/permissions/metadata-permissions/services/caller-visible-flat-entity-maps.service';

@Module({
  imports: [WorkspaceManyOrAllFlatEntityMapsCacheModule],
  providers: [CallerVisibleFlatEntityMapsService],
  exports: [CallerVisibleFlatEntityMapsService],
})
export class CallerVisibleFlatEntityMapsModule {}
