import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { isLogicFunctionInApplicationLambdaExecutor } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-logic-function-in-application-lambda-executor.util';
import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import {
  WARM_UP_LOGIC_FUNCTION_JOB_NAME,
  WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
  type WarmUpLogicFunctionJobData,
} from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-logic-function.job-constants';
import { buildLogicFunctionWarmUpJobs } from 'src/engine/core-modules/logic-function/logic-function-warm-up/utils/build-logic-function-warm-up-jobs.util';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Command({
  name: 'logic-function:restore-lambdas',
  description:
    'Recreate in the background one Lambda per logic function, before turning IS_APPLICATION_LAMBDA_ENABLED off',
})
export class RestoreLogicFunctionLambdasCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly logicFunctionExecutorService: LogicFunctionExecutorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectMessageQueue(MessageQueue.lambdaManagementQueue)
    private readonly lambdaManagementQueueService: MessageQueueService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    if (
      !(await this.logicFunctionExecutorService.isApplicationExecutorEnabled(
        workspaceId,
      ))
    ) {
      return;
    }

    const { flatApplicationMaps, flatLogicFunctionMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
        'flatLogicFunctionMaps',
      ]);
    const flatLogicFunctions = Object.values(
      flatLogicFunctionMaps.byUniversalIdentifier,
    ).filter(isDefined);

    for (const flatApplication of Object.values(
      flatApplicationMaps.byId,
    ).filter(isDefined)) {
      const logicFunctionUniversalIdentifiers = flatLogicFunctions
        .filter((flatLogicFunction) =>
          isLogicFunctionInApplicationLambdaExecutor({
            flatLogicFunction,
            flatApplication,
          }),
        )
        .map(({ universalIdentifier }) => universalIdentifier);

      if (logicFunctionUniversalIdentifiers.length === 0) {
        continue;
      }

      if (options.dryRun !== true) {
        await this.lambdaManagementQueueService.bulkAdd<WarmUpLogicFunctionJobData>(
          WARM_UP_LOGIC_FUNCTION_JOB_NAME,
          buildLogicFunctionWarmUpJobs({
            workspaceId,
            applicationId: flatApplication.id,
            applicationUniversalIdentifier: flatApplication.universalIdentifier,
            logicFunctionUniversalIdentifiers,
          }),
          WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
        );
      }

      this.logger.log(
        `${options.dryRun ? 'Would queue' : 'Queued'} ${logicFunctionUniversalIdentifiers.length} Lambda(s) of application "${flatApplication.name}" (${flatApplication.id}) in workspace ${workspaceId}`,
      );
    }
  }
}
