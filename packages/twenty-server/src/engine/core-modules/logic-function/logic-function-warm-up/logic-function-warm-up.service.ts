import { Injectable, Logger } from '@nestjs/common';

import {
  WARM_UP_LOGIC_FUNCTION_JOB_NAME,
  WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
  type WarmUpLogicFunctionJobData,
} from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-logic-function.job-constants';
import { findLogicFunctionUniversalIdentifiersToWarmUp } from 'src/engine/core-modules/logic-function/logic-function-warm-up/utils/find-logic-function-universal-identifiers-to-warm-up.util';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { type WorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration.type';

@Injectable()
export class LogicFunctionWarmUpService {
  private readonly logger = new Logger(LogicFunctionWarmUpService.name);

  constructor(
    @InjectMessageQueue(MessageQueue.lambdaManagementQueue)
    private readonly lambdaManagementQueueService: MessageQueueService,
  ) {}

  async enqueueForWorkspaceMigration({
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
    workspaceMigration,
  }: {
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
    workspaceMigration: WorkspaceMigration;
  }): Promise<void> {
    const logicFunctionUniversalIdentifiers =
      findLogicFunctionUniversalIdentifiersToWarmUp(workspaceMigration);

    if (logicFunctionUniversalIdentifiers.length === 0) {
      return;
    }

    try {
      await this.lambdaManagementQueueService.bulkAdd<WarmUpLogicFunctionJobData>(
        WARM_UP_LOGIC_FUNCTION_JOB_NAME,
        logicFunctionUniversalIdentifiers.map(
          (logicFunctionUniversalIdentifier) => ({
            data: {
              workspaceId,
              applicationId,
              logicFunctionUniversalIdentifier,
            },
            workspaceId,
            applicationUniversalIdentifier,
          }),
        ),
        WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
      );
    } catch (error) {
      this.logger.error(
        `Failed to enqueue warm-up for application ${applicationId} in workspace ${workspaceId}: ` +
          `${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
