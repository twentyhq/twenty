import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import {
  MATERIALIZE_CAMPAIGN_CHUNK_JOB,
  MATERIALIZE_CAMPAIGN_JOB,
} from 'src/engine/core-modules/emailing-domain/constants/campaign.constant';
import { SEND_CAMPAIGN_EMAIL_BATCH_JOB } from 'src/engine/core-modules/emailing-domain/constants/send-campaign-email-batch-job.constant';
import { type MaterializeCampaignChunkJobData } from 'src/engine/core-modules/emailing-domain/types/materialize-campaign-chunk-job-data.type';
import { type MaterializeCampaignJobData } from 'src/engine/core-modules/emailing-domain/types/materialize-campaign-job-data.type';
import { type SendCampaignEmailBatchJobData } from 'src/engine/core-modules/emailing-domain/types/send-campaign-email-batch-job-data.type';
import { QUEUE_JOB_FAILED_EVENT } from 'src/engine/core-modules/message-queue/constants/queue-job-failed-event.constant';
import { type QueueJobFailedEvent } from 'src/engine/core-modules/message-queue/types/queue-job-failed-event.type';
import { MessageCampaignRecoveryService } from 'src/modules/emailing/services/message-campaign-recovery.service';

@Injectable()
export class CampaignFailedJobListener {
  constructor(
    private readonly messageCampaignRecoveryService: MessageCampaignRecoveryService,
  ) {}

  @OnEvent(QUEUE_JOB_FAILED_EVENT)
  async handleJobFailed({ job }: QueueJobFailedEvent): Promise<void> {
    switch (job.name) {
      case SEND_CAMPAIGN_EMAIL_BATCH_JOB:
      case MATERIALIZE_CAMPAIGN_CHUNK_JOB: {
        const { workspaceId, campaignId, recipients } = job.data as
          | SendCampaignEmailBatchJobData
          | MaterializeCampaignChunkJobData;

        await this.messageCampaignRecoveryService.scheduleRecovery({
          workspaceId,
          campaignId,
          deliveryIds: recipients.map((recipient) => recipient.messageId),
        });

        return;
      }
      case MATERIALIZE_CAMPAIGN_JOB: {
        const { workspaceId, campaignId } =
          job.data as MaterializeCampaignJobData;

        await this.messageCampaignRecoveryService.scheduleRecovery({
          workspaceId,
          campaignId,
          deliveryIds: [],
        });

        return;
      }
    }
  }
}
