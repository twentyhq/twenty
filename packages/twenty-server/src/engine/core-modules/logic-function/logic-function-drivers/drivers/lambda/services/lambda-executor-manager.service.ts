import {
  CreateFunctionCommand,
  type CreateFunctionCommandInput,
  DeleteFunctionCommand,
  type GetFunctionCommandOutput,
  ResourceNotFoundException,
  TagResourceCommand,
} from '@aws-sdk/client-lambda';
import { Logger } from '@nestjs/common';
import { isDefined } from 'twenty-shared/utils';

import { type CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import {
  CacheLockException,
  CacheLockExceptionCode,
} from 'src/engine/core-modules/cache-lock/exceptions/cache-lock.exception';
import {
  BUILD_LOCK_MAX_RETRIES,
  BUILD_LOCK_RETRY_MS,
  BUILD_LOCK_TTL_MS,
  EXECUTOR_CONFIGURATION_TIMEOUT_IN_SECONDS,
  EXECUTOR_LAMBDA_TIMEOUT_SECONDS,
  LAMBDA_EPHEMERAL_STORAGE_MB,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { LOGIC_FUNCTION_RUNTIME } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { type LambdaDriverOptions } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';
import { type LambdaExecutorContext } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-context.type';
import { type LambdaExecutorReference } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-reference.type';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { type LambdaExecutorCodeService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-code.service';
import { type LambdaExecutorConfigurationService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-configuration.service';
import { buildLambdaResourceTags } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-lambda-resource-tags.util';
import { getLambdaExecutorFunctionName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-executor-function-name.util';
import { type ExecutableFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/executable-flat-logic-function.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type ExecutorState = {
  lambdaExecutor: GetFunctionCommandOutput | undefined;
  isConfigured: boolean;
  isCodeInstalled: boolean;
};

const isExecutorUpToDate = ({ isConfigured, isCodeInstalled }: ExecutorState) =>
  isConfigured && isCodeInstalled;

export class LambdaExecutorManagerService {
  private readonly logger = new Logger(LambdaExecutorManagerService.name);

  constructor(
    private readonly options: Pick<
      LambdaDriverOptions,
      'lambdaRole' | 'resourceTags' | 'executorMemoryMb'
    >,
    private readonly awsClient: LambdaAwsClientService,
    private readonly executorConfiguration: LambdaExecutorConfigurationService,
    private readonly executorCode: LambdaExecutorCodeService,
    private readonly cacheLockService: CacheLockService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async getLambdaExecutor(
    flatLogicFunction: ExecutableFlatLogicFunction,
  ): Promise<GetFunctionCommandOutput | undefined> {
    return this.awsClient.getFunction(
      getLambdaExecutorFunctionName(flatLogicFunction),
    );
  }

  async clearLambdaExecutorCache(
    executorReference: LambdaExecutorReference,
  ): Promise<void> {
    await this.awsClient.clearFunctionCache(
      getLambdaExecutorFunctionName(executorReference),
    );
  }

  async delete(executorReference: LambdaExecutorReference): Promise<void> {
    const lambdaClient = await this.awsClient.getLambdaClient();

    try {
      await lambdaClient.send(
        new DeleteFunctionCommand({
          FunctionName: getLambdaExecutorFunctionName(executorReference),
        }),
      );
    } catch (error) {
      if (!(error instanceof ResourceNotFoundException)) {
        throw error;
      }
    }

    await this.clearLambdaExecutorCache(executorReference);
  }

  async ensureExecutorRunnable(
    context: LambdaExecutorContext,
  ): Promise<{ isPrebuiltBundlePending: boolean }> {
    const executorState = await this.getExecutorState(context);

    if (isExecutorUpToDate(executorState)) {
      return { isPrebuiltBundlePending: false };
    }

    const { lambdaExecutor, isConfigured } = executorState;

    if (
      isDefined(lambdaExecutor) &&
      isConfigured &&
      !this.executorCode.isExecutorOutdated(lambdaExecutor)
    ) {
      return { isPrebuiltBundlePending: true };
    }

    await this.ensureExecutorUpToDate(context);

    return { isPrebuiltBundlePending: false };
  }

  async ensureExecutorUpToDate(context: LambdaExecutorContext): Promise<void> {
    if (isExecutorUpToDate(await this.getExecutorState(context))) {
      return;
    }

    const lockKey = `lambda-build:${getLambdaExecutorFunctionName(context.flatLogicFunction)}`;

    try {
      await this.cacheLockService.withLock(
        async () => {
          // Refresh the application before re-checking: another process may
          // have rebuilt the SDK layer (and cleared isSdkLayerStale) while we
          // were waiting for the lock, and our request-time snapshot cannot
          // see it. Without this, every queued waiter rebuilds again.
          const refreshedContext = await this.refreshContext(context);

          // The cached function can predate a create or update still running
          // on AWS, and Lambda rejects a new update until that one finishes.
          await this.clearLambdaExecutorCache(
            refreshedContext.flatLogicFunction,
          );
          await this.waitForExecutorChangeInProgress(
            refreshedContext.flatLogicFunction,
          );

          const executorState = await this.getExecutorState(refreshedContext);

          if (isExecutorUpToDate(executorState)) {
            return;
          }

          try {
            await this.upsertExecutor({
              ...refreshedContext,
              ...executorState,
            });
          } finally {
            await this.clearLambdaExecutorCache(
              refreshedContext.flatLogicFunction,
            );
          }
        },
        lockKey,
        {
          ttl: BUILD_LOCK_TTL_MS,
          ms: BUILD_LOCK_RETRY_MS,
          maxRetries: BUILD_LOCK_MAX_RETRIES,
        },
      );
    } catch (error) {
      const isLockAcquisitionTimeout =
        error instanceof CacheLockException &&
        error.code === CacheLockExceptionCode.LOCK_ACQUISITION_TIMEOUT;

      if (!isLockAcquisitionTimeout) {
        throw error;
      }

      // Lock wait budget exhausted. If concurrent builds left the executor in
      // a usable state, proceed with the invocation instead of failing it.
      const executorState = await this.getExecutorState(
        await this.refreshContext(context),
      );

      if (!isExecutorUpToDate(executorState)) {
        throw error;
      }

      this.logger.warn(
        `Lock acquisition timed out for ${lockKey} but executor is up to date, proceeding`,
      );
    }
  }

  private async refreshContext(
    context: LambdaExecutorContext,
  ): Promise<LambdaExecutorContext> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(
        context.flatLogicFunction.workspaceId,
        ['flatApplicationMaps'],
        { checkFreshness: true },
      );

    const refreshedFlatApplication =
      flatApplicationMaps.byId[context.flatApplication.id];

    return {
      ...context,
      flatApplication: refreshedFlatApplication ?? context.flatApplication,
    };
  }

  private async waitForExecutorChangeInProgress(
    flatLogicFunction: ExecutableFlatLogicFunction,
  ): Promise<void> {
    const functionName = getLambdaExecutorFunctionName(flatLogicFunction);
    const configuration = (await this.getLambdaExecutor(flatLogicFunction))
      ?.Configuration;

    if (configuration?.State === 'Pending') {
      await this.awsClient.waitFunctionActive(
        functionName,
        EXECUTOR_CONFIGURATION_TIMEOUT_IN_SECONDS,
      );
    } else if (configuration?.LastUpdateStatus === 'InProgress') {
      await this.awsClient.waitFunctionUpdated(
        functionName,
        EXECUTOR_CONFIGURATION_TIMEOUT_IN_SECONDS,
      );
    } else {
      return;
    }

    await this.clearLambdaExecutorCache(flatLogicFunction);
  }

  private async getExecutorState({
    flatLogicFunction,
    flatApplication,
    isEgressProxied,
  }: LambdaExecutorContext): Promise<ExecutorState> {
    const lambdaExecutor = await this.getLambdaExecutor(flatLogicFunction);

    if (!isDefined(lambdaExecutor)) {
      return { lambdaExecutor, isConfigured: false, isCodeInstalled: false };
    }

    return {
      lambdaExecutor,
      isConfigured: await this.executorConfiguration.isConfigured({
        flatApplication,
        lambdaExecutor,
        isEgressProxied,
      }),
      isCodeInstalled: this.executorCode.isInstalled({
        flatLogicFunction,
        lambdaExecutor,
      }),
    };
  }

  private async upsertExecutor({
    lambdaExecutor,
    isConfigured,
    isCodeInstalled,
    ...context
  }: LambdaExecutorContext & ExecutorState): Promise<void> {
    const { flatLogicFunction, flatApplication } = context;

    if (!isDefined(lambdaExecutor)) {
      await this.createExecutor(context);
      await this.awsClient.waitFunctionActive(
        getLambdaExecutorFunctionName(flatLogicFunction),
        EXECUTOR_CONFIGURATION_TIMEOUT_IN_SECONDS,
      );

      return;
    }

    const codeZip = isCodeInstalled
      ? undefined
      : await this.executorCode.buildZip(context);
    let tags: Record<string, string> = {};

    if (!isConfigured) {
      await this.executorConfiguration.update(
        context,
        lambdaExecutor.Configuration?.VpcConfig,
      );

      tags = this.executorConfiguration.getTags(flatApplication);
    }

    if (isDefined(codeZip)) {
      await this.executorCode.upload({ flatLogicFunction, codeZip });

      tags = { ...tags, ...this.executorCode.getTags(flatLogicFunction) };
    }

    if (Object.keys(tags).length > 0) {
      const lambdaClient = await this.awsClient.getLambdaClient();

      await lambdaClient.send(
        new TagResourceCommand({
          Resource: lambdaExecutor.Configuration?.FunctionArn,
          Tags: tags,
        }),
      );
    }
  }

  private async createExecutor(context: LambdaExecutorContext): Promise<void> {
    const { flatLogicFunction, flatApplication } = context;
    const codeZip = await this.executorCode.buildZip(context);
    const { depsLayerArn, sdkLayerArn } =
      await this.executorConfiguration.ensureLayers(context);

    // SDK layer listed last so it overwrites the stub twenty-client-sdk
    // from the deps layer (later layers take precedence in /opt merge).
    const params: CreateFunctionCommandInput = {
      Code: { ZipFile: codeZip },
      FunctionName: getLambdaExecutorFunctionName(flatLogicFunction),
      Layers: [depsLayerArn, sdkLayerArn],
      Handler: 'index.handler',
      Role: this.options.lambdaRole,
      Runtime: LOGIC_FUNCTION_RUNTIME,
      Timeout: EXECUTOR_LAMBDA_TIMEOUT_SECONDS,
      MemorySize: this.options.executorMemoryMb,
      EphemeralStorage: { Size: LAMBDA_EPHEMERAL_STORAGE_MB },
      VpcConfig: this.executorConfiguration.buildVpcConfig({
        isEgressProxied: context.isEgressProxied,
      }),
      Tags: {
        ...buildLambdaResourceTags({
          resourceTags: this.options.resourceTags,
          sdkClientCoreChecksum: flatApplication.sdkClientCoreChecksum,
        }),
        ...this.executorCode.getTags(flatLogicFunction),
      },
    };

    const lambdaClient = await this.awsClient.getLambdaClient();

    await lambdaClient.send(new CreateFunctionCommand(params));
  }
}
