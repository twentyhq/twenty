/* @license Enterprise */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BillingApplicationTrialConversionCronCommand } from 'src/engine/core-modules/billing/application-trials/crons/commands/billing-application-trial-conversion.cron.command';
import { BillingApplicationTrialEntity } from 'src/engine/core-modules/billing/application-trials/entities/billing-application-trial.entity';
import { BillingApplicationTrialService } from 'src/engine/core-modules/billing/application-trials/services/billing-application-trial.service';

@Module({
  imports: [TypeOrmModule.forFeature([BillingApplicationTrialEntity])],
  providers: [
    BillingApplicationTrialService,
    BillingApplicationTrialConversionCronCommand,
  ],
  exports: [
    BillingApplicationTrialService,
    BillingApplicationTrialConversionCronCommand,
  ],
})
export class BillingApplicationTrialModule {}
