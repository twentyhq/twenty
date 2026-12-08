import { Module } from '@nestjs/common';

import { PrivatableEntityVisibilityValidatorService } from 'src/engine/permissions/metadata-permissions/services/privatable-entity-visibility-validator.service';
import { MetadataShareReachModule } from 'src/engine/permissions/metadata-share/metadata-share-reach.module';

@Module({
  imports: [MetadataShareReachModule],
  providers: [PrivatableEntityVisibilityValidatorService],
  exports: [PrivatableEntityVisibilityValidatorService],
})
export class PrivatableEntityVisibilityValidatorModule {}
