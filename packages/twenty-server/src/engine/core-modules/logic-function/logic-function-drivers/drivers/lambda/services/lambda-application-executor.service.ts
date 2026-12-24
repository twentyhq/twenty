import { isDefined } from 'twenty-shared/utils';

import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { type LambdaExecutorManagerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-manager.service';
import { type LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';
import { type LambdaExecutorContext } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-context.type';
import { getApplicationLambdaExecutorDefinition } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-application-lambda-executor-definition.util';
import { getApplicationLambdaExecutorName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-application-lambda-executor-name.util';
import {
  type LogicFunctionDeleteApplicationResourcesParams,
  type LogicFunctionWarmUpApplicationParams,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

export class LambdaApplicationExecutorService {
  constructor(
    private readonly executorManager: LambdaExecutorManagerService,
    private readonly lambdaNetworkService: LambdaNetworkService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  // Returns the name of the Lambda, or undefined when the application has nothing to install.
  async ensureUpToDate({
    workspaceId,
    applicationId,
  }: LogicFunctionWarmUpApplicationParams): Promise<string | undefined> {
    const getFreshContext = () =>
      this.getFreshContext({ workspaceId, applicationId });
    const context = await getFreshContext();

    if (!isDefined(context)) {
      return undefined;
    }

    const isUpToDate = await this.executorManager.ensureExecutorUpToDate({
      context,
      refreshContext: getFreshContext,
    });

    return isUpToDate ? context.executorDefinition.functionName : undefined;
  }

  async delete(
    params: LogicFunctionDeleteApplicationResourcesParams,
  ): Promise<void> {
    await this.executorManager.deleteOnceBuilt(
      getApplicationLambdaExecutorName(params),
    );
  }

  private async getFreshContext({
    workspaceId,
    applicationId,
  }: LogicFunctionWarmUpApplicationParams): Promise<
    LambdaExecutorContext | undefined
  > {
    const { flatApplicationMaps, flatLogicFunctionMaps } =
      await this.workspaceCacheService.getOrRecompute(
        workspaceId,
        ['flatApplicationMaps', 'flatLogicFunctionMaps'],
        { checkFreshness: true },
      );
    const flatApplication = findActiveFlatApplicationById(
      flatApplicationMaps,
      applicationId,
    );

    if (!isDefined(flatApplication)) {
      return undefined;
    }

    const executorDefinition = getApplicationLambdaExecutorDefinition({
      workspaceId,
      flatApplication,
      flatLogicFunctions: Object.values(
        flatLogicFunctionMaps.byUniversalIdentifier,
      ).filter(isDefined),
    });

    return isDefined(executorDefinition)
      ? {
          executorDefinition,
          flatApplication,
          // Runs go through the proxy for the same applications: those that declare their outbound hosts.
          isEgressProxied:
            isDefined(flatApplication.allowedOutboundHosts) &&
            isDefined(this.lambdaNetworkService.getEgressProxyConfig()),
        }
      : undefined;
  }
}
