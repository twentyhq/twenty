/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { SYNC_ACCESS_GROUPS_OPERATION_NAME } from 'src/engine/permissions/internal/access-group/constants/sync-access-groups-operation-name.constant';
import { AccessGroupSyncService } from 'src/engine/permissions/internal/access-group/services/access-group-sync.service';
import { type SyncAccessGroupsJobData } from 'src/engine/permissions/internal/access-group/types/sync-access-groups-job-data.type';
import { DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';

@Injectable()
export class RequestedAccessGroupSyncService {
  constructor(
    private readonly accessGroupSyncService: AccessGroupSyncService,
    private readonly deferredWorkspaceOperationRunnerService: DeferredWorkspaceOperationRunnerService,
  ) {}

  async syncRequestedAccessGroups({
    workspaceId,
    isRelatedRecordPathChanged = false,
  }: SyncAccessGroupsJobData): Promise<void> {
    // Read before the sync: a request made while it runs may not be covered by it
    const coveredRequests =
      await this.deferredWorkspaceOperationRunnerService.findWaitingOperations({
        workspaceId,
        name: SYNC_ACCESS_GROUPS_OPERATION_NAME,
      });

    await this.accessGroupSyncService.syncAccessGroups({
      workspaceId,
      isRelatedRecordPathChanged:
        isRelatedRecordPathChanged ||
        coveredRequests.some(
          ({ payload }) => payload.isRelatedRecordPathChanged,
        ),
    });

    await this.deferredWorkspaceOperationRunnerService.deleteWaitingOperations({
      workspaceId,
      ids: coveredRequests.map(({ id }) => id),
    });
  }
}
