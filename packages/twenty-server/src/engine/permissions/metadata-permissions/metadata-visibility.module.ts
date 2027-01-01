import { Module } from '@nestjs/common';

import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [WorkspaceCacheModule],
  providers: [MetadataVisibilityService],
  exports: [MetadataVisibilityService],
})
export class MetadataVisibilityModule {}
