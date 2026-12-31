import { Module } from '@nestjs/common';

import { ApplicationMetadataTargetService } from 'src/engine/core-modules/application/application-metadata-target/application-metadata-target.service';
import { ApplicationRegistrationLookupModule } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';

@Module({
  imports: [
    ApplicationModule,
    ApplicationRegistrationLookupModule,
    FeatureFlagModule,
  ],
  providers: [ApplicationMetadataTargetService],
  exports: [ApplicationMetadataTargetService],
})
export class ApplicationMetadataTargetModule {}
