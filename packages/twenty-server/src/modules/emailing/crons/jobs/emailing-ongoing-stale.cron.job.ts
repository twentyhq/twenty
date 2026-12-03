import { MessageCampaignStatus } from 'twenty-shared/types';

import { RECOVER_WORKSPACE_STALE_CAMPAIGNS_JOB } from 'src/engine/core-modules/emailing-domain/constants/campaign.constant';
import { SentryCronMonitor } from 'src/engine/core-modules/cron/sentry-cron-monitor.decorator';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { CAMPAIGN_SENDING_STALE_THRESHOLD_MS } from 'src/modules/emailing/constants/campaign-sending-stale-threshold-ms.constant';
import { EMAILING_ONGOING_STALE_CRON_PATTERN } from 'src/modules/emailing/constants/emailing-ongoing-stale-cron-pattern.constant';
import { CampaignWorkspaceJobService } from 'src/modules/emailing/services/campaign-workspace-job.service';

@Processor(MessageQueue.cronQueue)
export class EmailingOngoingStaleCronJob {
  constructor(
    private readonly campaignWorkspaceJobService: CampaignWorkspaceJobService,
  ) {}

  @Process(EmailingOngoingStaleCronJob.name)
  @SentryCronMonitor(
    EmailingOngoingStaleCronJob.name,
    EMAILING_ONGOING_STALE_CRON_PATTERN,
  )
  async handle(): Promise<void> {
    await this.campaignWorkspaceJobService.enqueueJobForWorkspacesWithMatchingCampaign(
      {
        jobName: RECOVER_WORKSPACE_STALE_CAMPAIGNS_JOB,
        probe: {
          condition: `"status" IN ($1, $2) AND "updatedAt" < $3`,
          parameters: [
            MessageCampaignStatus.SENDING,
            MessageCampaignStatus.CANCELED,
            new Date(Date.now() - CAMPAIGN_SENDING_STALE_THRESHOLD_MS),
          ],
        },
      },
    );
  }
}
