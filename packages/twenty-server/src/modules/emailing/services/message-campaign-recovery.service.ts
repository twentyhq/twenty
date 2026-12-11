import { Injectable, Logger } from '@nestjs/common';

import { MessageCampaignStatus } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { CAMPAIGN_DELIVERY_CLAIM_TTL_MS } from 'src/engine/core-modules/emailing-domain/constants/campaign-delivery-claim-ttl-ms.constant';
import { CAMPAIGN_JOB_RETRY_LIMIT } from 'src/engine/core-modules/emailing-domain/constants/campaign-job-retry-limit.constant';
import { RECOVER_CAMPAIGN_JOB } from 'src/engine/core-modules/emailing-domain/constants/campaign.constant';
import { type RecoverCampaignJobData } from 'src/engine/core-modules/emailing-domain/types/recover-campaign-job-data.type';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { MessageCampaignLifecycleService } from 'src/modules/emailing/services/message-campaign-lifecycle.service';
import { MessageCampaignStatisticsService } from 'src/modules/emailing/services/message-campaign-statistics.service';

@Injectable()
export class MessageCampaignRecoveryService {
  private readonly logger = new Logger(MessageCampaignRecoveryService.name);

  constructor(
    private readonly messageCampaignLifecycleService: MessageCampaignLifecycleService,
    private readonly messageCampaignStatisticsService: MessageCampaignStatisticsService,
    @InjectMessageQueue(MessageQueue.campaignQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {}

  // Delayed past the claim TTL so a run the queue gave up on, but which is
  // still settling its rows, finishes before they are failed.
  async scheduleRecovery(data: RecoverCampaignJobData): Promise<void> {
    await this.messageQueueService.add<RecoverCampaignJobData>(
      RECOVER_CAMPAIGN_JOB,
      data,
      {
        delay: CAMPAIGN_DELIVERY_CLAIM_TTL_MS,
        retryLimit: CAMPAIGN_JOB_RETRY_LIMIT,
        workspaceId: data.workspaceId,
        isWorkspaceJob: true,
      },
    );
  }

  async recoverCampaign({
    workspaceId,
    campaignId,
    deliveryIds,
  }: RecoverCampaignJobData): Promise<void> {
    const counts =
      await this.messageCampaignStatisticsService.countDeliveriesByState({
        workspaceId,
        campaignId,
      });

    if (counts.totalCount === 0) {
      const released =
        await this.messageCampaignLifecycleService.transitionCampaignStatus({
          workspaceId,
          campaignId,
          from: MessageCampaignStatus.SENDING,
          to: MessageCampaignStatus.DRAFT,
        });

      if (released) {
        this.logger.warn(
          `Campaign ${campaignId} of workspace ${workspaceId} materialized no message and was released back to draft`,
        );
      }

      return;
    }

    if (isNonEmptyArray(deliveryIds)) {
      const stalledCount =
        await this.messageCampaignLifecycleService.failDeliveriesWithExpiredClaims(
          { workspaceId, campaignId, deliveryIds },
        );

      const orphanedCount =
        await this.messageCampaignLifecycleService.failOrphanedQueuedDeliveries(
          { workspaceId, campaignId, deliveryIds },
        );

      if (stalledCount + orphanedCount > 0) {
        this.logger.warn(
          `Campaign ${campaignId} of workspace ${workspaceId} failed ${stalledCount} stalled and ${orphanedCount} queued message(s) left by a dead job`,
        );
      }
    }

    await this.messageCampaignLifecycleService.finalizeCampaignIfComplete({
      workspaceId,
      campaignId,
    });

    await this.messageCampaignStatisticsService.scheduleRefresh({
      workspaceId,
      campaignId,
    });
  }
}
