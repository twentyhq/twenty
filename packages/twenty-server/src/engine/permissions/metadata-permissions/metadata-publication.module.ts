import { Module } from '@nestjs/common';

import { MetadataPublicationService } from 'src/engine/permissions/metadata-permissions/services/metadata-publication.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [PermissionsModule],
  providers: [MetadataPublicationService],
  exports: [MetadataPublicationService],
})
export class MetadataPublicationModule {}
