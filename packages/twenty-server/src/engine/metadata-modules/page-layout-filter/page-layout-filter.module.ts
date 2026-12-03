import { Module } from '@nestjs/common';

import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PageLayoutFilterService } from 'src/engine/metadata-modules/page-layout-filter/services/page-layout-filter.service';

@Module({
  imports: [FeatureFlagModule, WorkspaceManyOrAllFlatEntityMapsCacheModule],
  providers: [PageLayoutFilterService],
  exports: [PageLayoutFilterService],
})
export class PageLayoutFilterModule {}
