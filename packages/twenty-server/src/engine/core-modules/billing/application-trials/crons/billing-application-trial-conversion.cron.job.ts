/* @license Enterprise */

import { BILLING_APPLICATION_TRIAL_CONVERSION_CRON_PATTERN } from 'src/engine/core-modules/billing/application-trials/constants/billing-application-trial-conversion.cron-pattern.constant';
import { BillingApplicationTrialService } from 'src/engine/core-modules/billing/application-trials/services/billing-application-trial.service';
import { SentryCronMonitor } from 'src/engine/core-modules/cron/sentry-cron-monitor.decorator';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';

@Processor(MessageQueue.cronQueue)
export class BillingApplicationTrialConversionCronJob {
  constructor(
    private readonly billingApplicationTrialService: BillingApplicationTrialService,
  ) {}

  @Process(BillingApplicationTrialConversionCronJob.name)
  @SentryCronMonitor(
    BillingApplicationTrialConversionCronJob.name,
    BILLING_APPLICATION_TRIAL_CONVERSION_CRON_PATTERN,
  )
  async handle(): Promise<void> {
    await this.billingApplicationTrialService.enqueueEndedTrialConversions();
  }
}
