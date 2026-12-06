import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { SYNC_WORKSPACE_MEMBER_INDIVIDUAL_ROLES_JOB_NAME } from 'src/engine/permissions/workspace-member-individual-role/constants/sync-workspace-member-individual-roles-job-name.constant';
import { WorkspaceMemberIndividualRoleSyncService } from 'src/engine/permissions/workspace-member-individual-role/services/workspace-member-individual-role-sync.service';
import { type SyncWorkspaceMemberIndividualRolesJobData } from 'src/engine/permissions/workspace-member-individual-role/types/sync-workspace-member-individual-roles-job-data.type';

@Processor(MessageQueue.accessGroupQueue)
export class SyncWorkspaceMemberIndividualRolesJob {
  constructor(
    private readonly workspaceMemberIndividualRoleSyncService: WorkspaceMemberIndividualRoleSyncService,
  ) {}

  @Process(SYNC_WORKSPACE_MEMBER_INDIVIDUAL_ROLES_JOB_NAME)
  async handle({
    workspaceId,
  }: SyncWorkspaceMemberIndividualRolesJobData): Promise<void> {
    await this.workspaceMemberIndividualRoleSyncService.syncWorkspace(
      workspaceId,
    );
  }
}
