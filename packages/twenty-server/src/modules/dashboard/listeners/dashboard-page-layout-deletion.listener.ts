import { Injectable } from '@nestjs/common';

import { type ObjectRecordDestroyEvent } from 'twenty-shared/database-events';
import { isDefined } from 'twenty-shared/utils';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import {
  DashboardPageLayoutDeletionJob,
  type DashboardPageLayoutDeletionJobData,
} from 'src/modules/dashboard/jobs/dashboard-page-layout-deletion.job';
import { type DashboardWorkspaceEntity } from 'src/modules/dashboard/standard-objects/dashboard.workspace-entity';

// A listener rather than a query hook: a pre hook runs before the destroy is permission checked,
// and a post hook only sees the selected columns of a row that is already gone
@Injectable()
export class DashboardPageLayoutDeletionListener {
  constructor(
    @InjectMessageQueue(MessageQueue.deleteCascadeQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {}

  @OnDatabaseBatchEvent('dashboard', DatabaseEventAction.DESTROYED)
  async handleDestroyedEvent(
    payload: WorkspaceEventBatch<
      ObjectRecordDestroyEvent<DashboardWorkspaceEntity>
    >,
  ): Promise<void> {
    const pageLayoutIds = payload.events
      .map((event) => event.properties.before.pageLayoutId)
      .filter(isDefined);

    if (pageLayoutIds.length === 0) {
      return;
    }

    await this.messageQueueService.add<DashboardPageLayoutDeletionJobData>(
      DashboardPageLayoutDeletionJob.name,
      {
        workspaceId: payload.workspaceId,
        pageLayoutIds,
      },
      {
        workspaceId: payload.workspaceId,
        isWorkspaceJob: true,
      },
    );
  }
}
