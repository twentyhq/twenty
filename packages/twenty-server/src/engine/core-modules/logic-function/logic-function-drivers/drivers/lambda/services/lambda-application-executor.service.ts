import { Logger } from '@nestjs/common';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import {
  APPLICATION_WARM_UP_REQUEST_TTL_MS,
  LAMBDA_EXECUTOR_BUNDLE_PATH_MINIMUM_VERSION,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import {
  isExecutorUpToDate,
  type LambdaExecutorManagerService,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-manager.service';
import { type LambdaApplicationRetry } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-application-retry.type';
import { type LambdaApplicationRun } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-application-run.type';
import { type LambdaDriverOptions } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';
import { type LambdaExecutorContext } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-context.type';
import { getApplicationLambdaExecutorDefinition } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-application-lambda-executor-definition.util';
import { getApplicationLambdaExecutorName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-application-lambda-executor-name.util';
import { getLambdaBundlePathOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-bundle-path-or-throw.util';
import { getLambdaExecutorFunctionName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-executor-function-name.util';
import { getLogicFunctionLambdaExecutorDefinitionOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-logic-function-lambda-executor-definition-or-throw.util';
import { isLogicFunctionInApplicationLambdaExecutor } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-logic-function-in-application-lambda-executor.util';
import {
  type LogicFunctionDeleteApplicationResourcesParams,
  type LogicFunctionWarmUpApplicationParams,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { type ExecutableFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/executable-flat-logic-function.type';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

type ApplicationRunContext = {
  flatLogicFunction: ExecutableFlatLogicFunction;
  flatApplication: FlatApplication;
  isEgressProxied: boolean;
};

export class LambdaApplicationExecutorService {
  private readonly logger = new Logger(LambdaApplicationExecutorService.name);

  constructor(
    private readonly options: Pick<
      LambdaDriverOptions,
      | 'lambdaNetworkService'
      | 'workspaceCacheService'
      | 'cacheStorageService'
      | 'requestApplicationWarmUp'
    >,
    private readonly awsClient: LambdaAwsClientService,
    private readonly executorManager: LambdaExecutorManagerService,
  ) {}

  async prepareRun(
    context: ApplicationRunContext,
  ): Promise<LambdaApplicationRun | undefined> {
    const { flatLogicFunction, flatApplication, isEgressProxied } = context;

    if (
      isDefined(flatLogicFunction.executorNamePrefix) ||
      !isLogicFunctionInApplicationLambdaExecutor({
        flatLogicFunction,
        flatApplication,
      })
    ) {
      return undefined;
    }

    const { workspaceId } = flatLogicFunction;
    const run = {
      functionName: getApplicationLambdaExecutorName({
        workspaceId,
        applicationUniversalIdentifier: flatApplication.universalIdentifier,
      }),
      bundlePath: getLambdaBundlePathOrThrow(flatLogicFunction.checksum),
    };
    const isWarmUpRequested = isDefined(
      await this.options.cacheStorageService.get(
        this.getWarmUpRequestKey(run.functionName),
      ),
    );

    // Lambdas that do not exist are not cached: the request saves a lookup per run until this one does.
    if (!isWarmUpRequested) {
      const executorState = await this.executorManager.getExecutorState({
        executorDefinition: {
          functionName: run.functionName,
          workspaceId,
          bundles: [],
          // Other functions may have changed: only the bundle of this run matters, and its absence is reported.
          bundleChecksum: undefined,
          minimumExecutorVersion: LAMBDA_EXECUTOR_BUNDLE_PATH_MINIMUM_VERSION,
          shouldVerifyBundles: true,
        },
        flatApplication,
        isEgressProxied,
      });

      if (isExecutorUpToDate(executorState)) {
        return run;
      }

      if (isDefined(executorState.lambdaExecutor)) {
        await this.ensureUpToDateOrThrow(context);

        return run;
      }
    }

    const dedicatedExecutorState = await this.executorManager.getExecutorState({
      executorDefinition:
        getLogicFunctionLambdaExecutorDefinitionOrThrow(flatLogicFunction),
      flatApplication,
      isEgressProxied,
    });

    if (!isExecutorUpToDate(dedicatedExecutorState)) {
      await this.ensureUpToDateOrThrow(context);

      return run;
    }

    if (!isWarmUpRequested) {
      await this.requestWarmUp({ flatApplication, run, workspaceId });
    }

    return undefined;
  }

  // For a run whose bundle is missing: either the Lambda or the metadata of the run is behind an upgrade.
  async prepareRetry(
    context: ApplicationRunContext,
  ): Promise<LambdaApplicationRetry> {
    const { flatLogicFunction, flatApplication } = context;
    const { workspaceId } = flatLogicFunction;

    await this.awsClient.clearFunctionCache(
      getApplicationLambdaExecutorName({
        workspaceId,
        applicationUniversalIdentifier: flatApplication.universalIdentifier,
      }),
    );

    const functionName = await this.ensureUpToDateOrThrow(context);
    const { flatLogicFunctionMaps } =
      await this.options.workspaceCacheService.getOrRecompute(
        workspaceId,
        ['flatLogicFunctionMaps'],
        { checkFreshness: true },
      );
    const currentFlatLogicFunction =
      flatLogicFunctionMaps.byUniversalIdentifier[
        flatLogicFunction.universalIdentifier
      ];

    if (!isDefined(currentFlatLogicFunction)) {
      throw this.buildNotFoundException(flatLogicFunction);
    }

    return {
      functionName,
      bundlePath: getLambdaBundlePathOrThrow(currentFlatLogicFunction.checksum),
      handlerName: currentFlatLogicFunction.handlerName,
    };
  }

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

    const { functionName } = context.executorDefinition;

    await this.options.cacheStorageService.del(
      this.getWarmUpRequestKey(functionName),
    );

    return isUpToDate ? functionName : undefined;
  }

  async delete(
    params: LogicFunctionDeleteApplicationResourcesParams,
  ): Promise<void> {
    await this.executorManager.deleteOnceBuilt(
      getApplicationLambdaExecutorName(params),
    );
  }

  async findReplacedLogicFunctions({
    workspaceId,
    applicationId,
  }: LogicFunctionWarmUpApplicationParams): Promise<FlatLogicFunction[]> {
    const context = await this.getFreshContext({ workspaceId, applicationId });

    if (!isDefined(context)) {
      return [];
    }

    await this.awsClient.clearFunctionCache(
      context.executorDefinition.functionName,
    );

    if (
      !isExecutorUpToDate(await this.executorManager.getExecutorState(context))
    ) {
      return [];
    }

    const { flatLogicFunctionMaps } =
      await this.options.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatLogicFunctionMaps',
      ]);
    const replacedLogicFunctions: FlatLogicFunction[] = [];

    for (const flatLogicFunction of Object.values(
      flatLogicFunctionMaps.byUniversalIdentifier,
    ).filter(isDefined)) {
      if (
        isLogicFunctionInApplicationLambdaExecutor({
          flatLogicFunction,
          flatApplication: context.flatApplication,
        }) &&
        isDefined(
          await this.awsClient.getFunction(
            getLambdaExecutorFunctionName(flatLogicFunction),
          ),
        )
      ) {
        replacedLogicFunctions.push(flatLogicFunction);
      }
    }

    return replacedLogicFunctions;
  }

  private async ensureUpToDateOrThrow({
    flatLogicFunction,
    flatApplication,
  }: ApplicationRunContext): Promise<string> {
    const functionName = await this.ensureUpToDate({
      workspaceId: flatLogicFunction.workspaceId,
      applicationId: flatApplication.id,
    });

    if (!isDefined(functionName)) {
      throw this.buildNotFoundException(flatLogicFunction);
    }

    return functionName;
  }

  private async requestWarmUp({
    flatApplication,
    run: { functionName },
    workspaceId,
  }: {
    flatApplication: FlatApplication;
    run: LambdaApplicationRun;
    workspaceId: string;
  }): Promise<void> {
    const requestKey = this.getWarmUpRequestKey(functionName);

    try {
      const isFirstRequest = await this.options.cacheStorageService.setIfAbsent(
        requestKey,
        true,
        APPLICATION_WARM_UP_REQUEST_TTL_MS,
      );

      if (isFirstRequest) {
        await this.options.requestApplicationWarmUp({
          workspaceId,
          applicationId: flatApplication.id,
          applicationUniversalIdentifier: flatApplication.universalIdentifier,
        });
      }
    } catch (error) {
      // The run has a Lambda to run on, and the request is made again once it expires.
      this.logger.warn(
        `Could not request the Lambda '${functionName}': ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private getWarmUpRequestKey(functionName: string): string {
    return `${this.awsClient.getFunctionCacheKey(functionName)}:warm-up-requested`;
  }

  private buildNotFoundException({
    id,
  }: Pick<ExecutableFlatLogicFunction, 'id'>): LogicFunctionException {
    return new LogicFunctionException(
      `Function '${id}' does not exist`,
      LogicFunctionExceptionCode.LOGIC_FUNCTION_NOT_FOUND,
    );
  }

  private async getFreshContext({
    workspaceId,
    applicationId,
  }: LogicFunctionWarmUpApplicationParams): Promise<
    LambdaExecutorContext | undefined
  > {
    const { flatApplicationMaps, flatLogicFunctionMaps } =
      await this.options.workspaceCacheService.getOrRecompute(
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
            isDefined(this.options.lambdaNetworkService.getEgressProxyConfig()),
        }
      : undefined;
  }
}
