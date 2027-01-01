import { Scope } from '@nestjs/common';

import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { DashboardToPageLayoutSyncService } from 'src/modules/dashboard/services/dashboard-to-page-layout-sync.service';

export type DashboardPageLayoutDeletionJobData = {
  workspaceId: string;
  pageLayoutIds: string[];
};

@Processor({
  queueName: MessageQueue.deleteCascadeQueue,
  scope: Scope.REQUEST,
})
export class DashboardPageLayoutDeletionJob {
  constructor(
    private readonly dashboardToPageLayoutSyncService: DashboardToPageLayoutSyncService,
  ) {}

  @Process(DashboardPageLayoutDeletionJob.name)
  async handle(data: DashboardPageLayoutDeletionJobData): Promise<void> {
    await this.dashboardToPageLayoutSyncService.destroyPageLayoutsOfDestroyedDashboards(
      data,
    );
  }
}
