/* @license Enterprise */

import { Scope } from '@nestjs/common';

import { CONVERT_APPLICATION_TRIALS_JOB_NAME } from 'src/engine/core-modules/billing/application-trials/constants/convert-application-trials-job-name.constant';
import { BillingApplicationTrialService } from 'src/engine/core-modules/billing/application-trials/services/billing-application-trial.service';
import { BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';

export type ConvertApplicationTrialsJobData = {
  workspaceId: string;
};

@Processor({
  queueName: MessageQueue.billingQueue,
  scope: Scope.REQUEST,
})
export class ConvertApplicationTrialsJob {
  constructor(
    private readonly billingSubscriptionUpdateService: BillingSubscriptionUpdateService,
    private readonly billingApplicationTrialService: BillingApplicationTrialService,
  ) {}

  @Process(CONVERT_APPLICATION_TRIALS_JOB_NAME)
  async handle({
    workspaceId,
  }: ConvertApplicationTrialsJobData): Promise<void> {
    // Read before charging: a trial ending during the charge was not billed by it
    const endedBefore = new Date();

    const { isPaymentDeclined } =
      await this.billingSubscriptionUpdateService.chargeApplications({
        workspaceId,
      });

    await this.billingApplicationTrialService.recordEndedTrialsCharge({
      workspaceId,
      endedBefore,
      isPaymentDeclined,
    });
  }
}
