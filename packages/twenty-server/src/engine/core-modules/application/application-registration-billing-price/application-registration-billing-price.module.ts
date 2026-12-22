import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationRegistrationBillingPriceService } from 'src/engine/core-modules/application/application-registration-billing-price/application-registration-billing-price.service';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApplicationRegistrationEntity]),
    FeatureFlagModule,
  ],
  providers: [ApplicationRegistrationBillingPriceService],
  exports: [ApplicationRegistrationBillingPriceService],
})
export class ApplicationRegistrationBillingPriceModule {}
