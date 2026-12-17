/* @license Enterprise */

import { Module } from '@nestjs/common';

import { WorkspaceFlatMetadataShareMapCacheService } from 'src/engine/permissions/internal/metadata-share/services/workspace-flat-metadata-share-map-cache.service';

@Module({
  providers: [WorkspaceFlatMetadataShareMapCacheService],
})
export class WorkspaceFlatMetadataShareMapCacheModule {}
