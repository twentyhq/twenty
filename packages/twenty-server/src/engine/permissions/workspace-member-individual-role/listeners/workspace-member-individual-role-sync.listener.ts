import { Injectable } from '@nestjs/common';

import { WorkspaceMemberIndividualRoleSyncSchedulerService } from 'src/engine/permissions/workspace-member-individual-role/services/workspace-member-individual-role-sync-scheduler.service';
import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

@Injectable()
export class WorkspaceMemberIndividualRoleSyncListener {
  constructor(
    private readonly workspaceMemberIndividualRoleSyncSchedulerService: WorkspaceMemberIndividualRoleSyncSchedulerService,
  ) {}

  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.CREATED)
  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.DELETED)
  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.DESTROYED)
  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.RESTORED)
  async handleWorkspaceMemberChanged({
    workspaceId,
  }: Pick<WorkspaceEventBatch<never>, 'workspaceId'>): Promise<void> {
    await this.workspaceMemberIndividualRoleSyncSchedulerService.scheduleSync(
      workspaceId,
    );
  }
}
