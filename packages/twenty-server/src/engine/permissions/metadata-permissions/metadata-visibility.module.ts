import { Module } from '@nestjs/common';

import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { WorkspaceFlatMetadataShareMapCacheModule } from 'src/engine/permissions/metadata-share/workspace-flat-metadata-share-map-cache.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [WorkspaceCacheModule, WorkspaceFlatMetadataShareMapCacheModule],
  providers: [MetadataVisibilityService],
  exports: [MetadataVisibilityService],
})
export class MetadataVisibilityModule {}
