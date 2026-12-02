import { Module } from '@nestjs/common';

import { MinimalMetadataResolver } from 'src/engine/metadata-modules/minimal-metadata/minimal-metadata.resolver';
import { MinimalMetadataService } from 'src/engine/metadata-modules/minimal-metadata/minimal-metadata.service';
import { CallerVisibleFlatEntityMapsModule } from 'src/engine/permissions/metadata-permissions/caller-visible-flat-entity-maps.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [WorkspaceCacheModule, CallerVisibleFlatEntityMapsModule],
  providers: [MinimalMetadataResolver, MinimalMetadataService],
})
export class MinimalMetadataModule {}
