/* @license Enterprise */

import { Injectable, Logger } from '@nestjs/common';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { SYNC_ACCESS_GROUPS_JOB_NAME } from 'src/engine/permissions/internal/access-group/constants/sync-access-groups-job-name.constant';
import { SYNC_ACCESS_GROUPS_OPERATION_NAME } from 'src/engine/permissions/internal/access-group/constants/sync-access-groups-operation-name.constant';
import { type SyncAccessGroupsJobData } from 'src/engine/permissions/internal/access-group/types/sync-access-groups-job-data.type';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';

@Injectable()
export class AccessGroupSyncSchedulerService {
  private readonly logger = new Logger(AccessGroupSyncSchedulerService.name);

  constructor(
    @InjectMessageQueue(MessageQueue.accessGroupQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly deferredWorkspaceOperationRunnerService: DeferredWorkspaceOperationRunnerService,
  ) {}

  async scheduleSync({
    workspaceId,
    isRelatedRecordPathChanged = false,
  }: SyncAccessGroupsJobData): Promise<void> {
    await this.persistSyncRequest({ workspaceId, isRelatedRecordPathChanged });

    await this.messageQueueService.add<SyncAccessGroupsJobData>(
      SYNC_ACCESS_GROUPS_JOB_NAME,
      { workspaceId, isRelatedRecordPathChanged },
      {
        isWorkspaceJob: true,
        workspaceId,
        retryLimit: 3,
        deduplication: {
          id: `access-group-sync:${workspaceId}:${isRelatedRecordPathChanged}`,
          keepLastIfActive: true,
        },
      },
    );
  }

  // The queued job can be lost, the row stays until a sync covers it
  private async persistSyncRequest({
    workspaceId,
    isRelatedRecordPathChanged,
  }: Required<SyncAccessGroupsJobData>): Promise<void> {
    try {
      await this.deferredWorkspaceOperationRunnerService.persistWithoutTransaction(
        {
          workspaceId,
          applicationUniversalIdentifier:
            TWENTY_STANDARD_APPLICATION.universalIdentifier,
          deferredOperations: [
            {
              name: SYNC_ACCESS_GROUPS_OPERATION_NAME,
              payload: { isRelatedRecordPathChanged },
            },
          ],
        },
      );
    } catch (error) {
      // An upgrade from before 2.59 gets here before the table has its current name
      this.logger.error(
        `Failed to persist the access group sync of workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
