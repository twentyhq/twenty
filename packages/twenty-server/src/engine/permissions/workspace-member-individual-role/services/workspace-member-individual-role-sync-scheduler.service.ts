import { Injectable } from '@nestjs/common';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { SYNC_WORKSPACE_MEMBER_INDIVIDUAL_ROLES_JOB_NAME } from 'src/engine/permissions/workspace-member-individual-role/constants/sync-workspace-member-individual-roles-job-name.constant';
import { type SyncWorkspaceMemberIndividualRolesJobData } from 'src/engine/permissions/workspace-member-individual-role/types/sync-workspace-member-individual-roles-job-data.type';

@Injectable()
export class WorkspaceMemberIndividualRoleSyncSchedulerService {
  constructor(
    @InjectMessageQueue(MessageQueue.accessGroupQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {}

  async scheduleSync(workspaceId: string): Promise<void> {
    await this.messageQueueService.add<SyncWorkspaceMemberIndividualRolesJobData>(
      SYNC_WORKSPACE_MEMBER_INDIVIDUAL_ROLES_JOB_NAME,
      { workspaceId },
      { isWorkspaceJob: true, workspaceId, retryLimit: 3 },
    );
  }
}
