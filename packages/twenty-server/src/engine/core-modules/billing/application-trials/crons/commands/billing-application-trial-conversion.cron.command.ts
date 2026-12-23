/* @license Enterprise */

import { Command, CommandRunner } from 'nest-commander';

import { BILLING_APPLICATION_TRIAL_CONVERSION_CRON_PATTERN } from 'src/engine/core-modules/billing/application-trials/constants/billing-application-trial-conversion.cron-pattern.constant';
import { BillingApplicationTrialConversionCronJob } from 'src/engine/core-modules/billing/application-trials/crons/billing-application-trial-conversion.cron.job';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';

@Command({
  name: 'cron:billing:application-trial-conversion',
  description:
    'Starts a cron job to bill application prices whose free trial ended',
})
export class BillingApplicationTrialConversionCronCommand extends CommandRunner {
  constructor(
    @InjectMessageQueue(MessageQueue.cronQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {
    super();
  }

  async run(): Promise<void> {
    await this.messageQueueService.addCron<undefined>({
      jobName: BillingApplicationTrialConversionCronJob.name,
      data: undefined,
      options: {
        repeat: { pattern: BILLING_APPLICATION_TRIAL_CONVERSION_CRON_PATTERN },
      },
    });
  }
}
