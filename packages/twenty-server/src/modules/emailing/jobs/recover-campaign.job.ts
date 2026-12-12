import { RECOVER_CAMPAIGN_JOB } from 'src/engine/core-modules/emailing-domain/constants/campaign.constant';
import { type RecoverCampaignJobData } from 'src/engine/core-modules/emailing-domain/types/recover-campaign-job-data.type';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageCampaignRecoveryService } from 'src/modules/emailing/services/message-campaign-recovery.service';

@Processor(MessageQueue.campaignQueue)
export class RecoverCampaignJob {
  constructor(
    private readonly messageCampaignRecoveryService: MessageCampaignRecoveryService,
  ) {}

  @Process(RECOVER_CAMPAIGN_JOB)
  async handle(data: RecoverCampaignJobData): Promise<void> {
    await this.messageCampaignRecoveryService.recoverCampaign(data);
  }
}
