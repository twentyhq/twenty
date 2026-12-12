import { Injectable } from '@nestjs/common';

import { type ObjectRecordDestroyEvent } from 'twenty-shared/database-events';
import { isDefined } from 'twenty-shared/utils';

import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { DashboardToPageLayoutSyncService } from 'src/modules/dashboard/services/dashboard-to-page-layout-sync.service';
import { type DashboardWorkspaceEntity } from 'src/modules/dashboard/standard-objects/dashboard.workspace-entity';

@Injectable()
export class DashboardPageLayoutCleanupListener {
  constructor(
    private readonly dashboardToPageLayoutSyncService: DashboardToPageLayoutSyncService,
  ) {}

  @OnDatabaseBatchEvent('dashboard', DatabaseEventAction.DESTROYED)
  async handleDestroyedEvent(
    payload: WorkspaceEventBatch<
      ObjectRecordDestroyEvent<DashboardWorkspaceEntity>
    >,
  ): Promise<void> {
    await this.dashboardToPageLayoutSyncService.destroyUnlinkedDashboardPageLayouts(
      {
        pageLayoutIds: payload.events
          .map((event) => event.properties.before.pageLayoutId)
          .filter(isDefined),
        workspaceId: payload.workspaceId,
      },
    );
  }
}
