import { Module } from '@nestjs/common';

import { FlatEntityMapsVisibleToCallerService } from 'src/engine/permissions/metadata-permissions/services/flat-entity-maps-visible-to-caller.service';
import { WorkspaceFlatMetadataShareMapCacheModule } from 'src/engine/permissions/metadata-share/workspace-flat-metadata-share-map-cache.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [WorkspaceCacheModule, WorkspaceFlatMetadataShareMapCacheModule],
  providers: [FlatEntityMapsVisibleToCallerService],
  exports: [FlatEntityMapsVisibleToCallerService],
})
export class FlatEntityMapsVisibleToCallerModule {}
