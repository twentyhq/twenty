import { Module } from '@nestjs/common';

import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PageLayoutAccessService } from 'src/engine/metadata-modules/page-layout-access/services/page-layout-access.service';
import { ItemAccessModule } from 'src/engine/permissions/metadata-permissions/item-access.module';
import { MetadataVisibilityModule } from 'src/engine/permissions/metadata-permissions/metadata-visibility.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [
    ItemAccessModule,
    MetadataVisibilityModule,
    PermissionsModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [PageLayoutAccessService],
  exports: [PageLayoutAccessService],
})
export class PageLayoutAccessModule {}
