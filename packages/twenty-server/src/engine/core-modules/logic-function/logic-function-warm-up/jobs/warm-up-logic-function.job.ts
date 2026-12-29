import { isDefined } from 'twenty-shared/utils';

import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
import {
  WARM_UP_LOGIC_FUNCTION_JOB_NAME,
  type WarmUpLogicFunctionJobData,
} from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-logic-function.job-constants';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { isLogicFunctionReadyForPrebuiltInstall } from 'src/engine/metadata-modules/logic-function/utils/is-logic-function-ready-for-prebuilt-install.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Processor(MessageQueue.lambdaManagementQueue)
export class WarmUpLogicFunctionJob {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly logicFunctionExecutorService: LogicFunctionExecutorService,
    private readonly logicFunctionResourceService: LogicFunctionResourceService,
  ) {}

  @Process(WARM_UP_LOGIC_FUNCTION_JOB_NAME)
  async handle({
    workspaceId,
    applicationId,
    logicFunctionUniversalIdentifier,
  }: WarmUpLogicFunctionJobData): Promise<void> {
    const { flatLogicFunctionMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatLogicFunctionMaps',
      ]);

    const flatLogicFunction =
      flatLogicFunctionMaps.byUniversalIdentifier[
        logicFunctionUniversalIdentifier
      ];

    if (
      !isDefined(flatLogicFunction) ||
      flatLogicFunction.applicationId !== applicationId ||
      !isLogicFunctionReadyForPrebuiltInstall(flatLogicFunction)
    ) {
      return;
    }

    // A sync does not check that the built file was uploaded, and retrying cannot make it appear.
    const isBuiltFileUploaded =
      await this.logicFunctionResourceService.builtFileExists({
        workspaceId,
        applicationUniversalIdentifier:
          flatLogicFunction.applicationUniversalIdentifier,
        builtHandlerPath: flatLogicFunction.builtHandlerPath,
      });

    if (!isBuiltFileUploaded) {
      return;
    }

    await this.logicFunctionExecutorService.warmUp({
      workspaceId,
      logicFunctionId: flatLogicFunction.id,
    });
  }
}
