import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type ApplicationGrantRolePendingPermissions } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-pending-permissions.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF } from 'src/engine/core-modules/logic-function/logic-function-trigger/constants/logic-function-queue-retry-backoff.constant';
import {
  ApplicationLifecycleHookJob,
  type ApplicationLifecycleHookJobData,
} from 'src/engine/core-modules/logic-function/logic-function-trigger/jobs/application-lifecycle-hook.job';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';

@Injectable()
export class ApplicationPostPermissionsApprovalHookService {
  private readonly logger = new Logger(
    ApplicationPostPermissionsApprovalHookService.name,
  );

  constructor(
    @InjectMessageQueue(MessageQueue.applicationLifecycleHookQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {}

  // The grant is already written, so a failure here must not fail the approval
  async enqueuePostPermissionsApprovalHook({
    workspaceId,
    flatApplication,
    approvedVersion,
    approvedPermissions,
  }: {
    workspaceId: string;
    flatApplication: Pick<
      FlatApplication,
      'universalIdentifier' | 'postPermissionsApprovalLogicFunctionId'
    >;
    approvedVersion: string;
    approvedPermissions: ApplicationGrantRolePendingPermissions;
  }): Promise<void> {
    if (!isDefined(flatApplication.postPermissionsApprovalLogicFunctionId)) {
      return;
    }

    try {
      await this.messageQueueService.add<ApplicationLifecycleHookJobData>(
        ApplicationLifecycleHookJob.name,
        {
          logicFunctionId:
            flatApplication.postPermissionsApprovalLogicFunctionId,
          workspaceId,
          payload: { approvedVersion, approvedPermissions },
        },
        {
          workspaceId,
          applicationUniversalIdentifier: flatApplication.universalIdentifier,
          retryLimit: 3,
          backoff: LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF,
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to enqueue the post-permissions-approval hook of application ${flatApplication.universalIdentifier} in workspace ${workspaceId}: ${error}`,
      );
    }
  }
}
