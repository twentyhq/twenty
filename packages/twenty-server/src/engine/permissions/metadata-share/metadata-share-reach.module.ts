/* @license Enterprise */

import { Module } from '@nestjs/common';

import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { MetadataShareReachService } from 'src/engine/permissions/metadata-share/services/metadata-share-reach.service';
import { WorkspaceMetadataShareMapCacheService } from 'src/engine/permissions/metadata-share/services/workspace-metadata-share-map-cache.service';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [FeatureFlagModule, WorkspaceCacheModule],
  providers: [MetadataShareReachService, WorkspaceMetadataShareMapCacheService],
  exports: [MetadataShareReachService],
})
export class MetadataShareReachModule {}
