import { MessageCampaignStatus } from 'twenty-shared/types';

import { RECONCILE_WORKSPACE_CAMPAIGN_STATS_JOB } from 'src/engine/core-modules/emailing-domain/constants/campaign.constant';
import { SentryCronMonitor } from 'src/engine/core-modules/cron/sentry-cron-monitor.decorator';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { CAMPAIGN_STATS_RECONCILIATION_WINDOW_MS } from 'src/modules/emailing/constants/campaign-stats-reconciliation-window-ms.constant';
import { RECONCILE_CAMPAIGN_STATS_CRON_PATTERN } from 'src/modules/emailing/constants/reconcile-campaign-stats-cron-pattern.constant';
import { CampaignWorkspaceJobService } from 'src/modules/emailing/services/campaign-workspace-job.service';

@Processor(MessageQueue.cronQueue)
export class ReconcileCampaignStatsCronJob {
  constructor(
    private readonly campaignWorkspaceJobService: CampaignWorkspaceJobService,
  ) {}

  @Process(ReconcileCampaignStatsCronJob.name)
  @SentryCronMonitor(
    ReconcileCampaignStatsCronJob.name,
    RECONCILE_CAMPAIGN_STATS_CRON_PATTERN,
  )
  async handle(): Promise<void> {
    await this.campaignWorkspaceJobService.enqueueJobForWorkspacesWithMatchingCampaign(
      {
        jobName: RECONCILE_WORKSPACE_CAMPAIGN_STATS_JOB,
        probe: {
          condition: `"status" = $1 OR "sentAt" >= $2`,
          parameters: [
            MessageCampaignStatus.SENDING,
            new Date(Date.now() - CAMPAIGN_STATS_RECONCILIATION_WINDOW_MS),
          ],
        },
      },
    );
  }
}
