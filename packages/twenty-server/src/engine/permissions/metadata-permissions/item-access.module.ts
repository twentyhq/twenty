import { Module } from '@nestjs/common';

import { MetadataVisibilityModule } from 'src/engine/permissions/metadata-permissions/metadata-visibility.module';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [MetadataVisibilityModule, PermissionsModule],
  providers: [ItemAccessService],
  exports: [ItemAccessService],
})
export class ItemAccessModule {}
