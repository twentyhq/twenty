import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationRegistrationBillingService } from 'src/engine/core-modules/application/application-registration-billing/application-registration-billing.service';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ApplicationRegistrationEntity])],
  providers: [ApplicationRegistrationBillingService],
  exports: [ApplicationRegistrationBillingService],
})
export class ApplicationRegistrationBillingModule {}
