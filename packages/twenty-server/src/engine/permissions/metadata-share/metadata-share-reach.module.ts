/* @license Enterprise */

import { Module } from '@nestjs/common';

import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { MetadataShareReachService } from 'src/engine/permissions/metadata-share/services/metadata-share-reach.service';
import { WorkspaceFlatMetadataShareMapCacheModule } from 'src/engine/permissions/metadata-share/workspace-flat-metadata-share-map-cache.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    FeatureFlagModule,
    WorkspaceCacheModule,
    WorkspaceFlatMetadataShareMapCacheModule,
  ],
  providers: [MetadataShareReachService],
  exports: [MetadataShareReachService],
})
export class MetadataShareReachModule {}
