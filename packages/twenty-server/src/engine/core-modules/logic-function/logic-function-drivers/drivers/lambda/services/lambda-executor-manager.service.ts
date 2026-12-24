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
  DELETE_LOCK_MAX_RETRIES,
  EXECUTOR_CONFIGURATION_TIMEOUT_IN_SECONDS,
  EXECUTOR_LAMBDA_MEMORY_MB,
  EXECUTOR_LAMBDA_TIMEOUT_SECONDS,
  LAMBDA_EPHEMERAL_STORAGE_MB,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { LOGIC_FUNCTION_RUNTIME } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { type LambdaDriverOptions } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';
import { type LambdaExecutorContext } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-context.type';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { type LambdaExecutorCodeService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-code.service';
import { type LambdaExecutorConfigurationService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-configuration.service';
import { buildLambdaResourceTags } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-lambda-resource-tags.util';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type ExecutorState = {
  lambdaExecutor: GetFunctionCommandOutput | undefined;
  isConfigured: boolean;
  isCodeInstalled: boolean;
};

export const isExecutorUpToDate = ({
  isConfigured,
  isCodeInstalled,
}: ExecutorState) => isConfigured && isCodeInstalled;

export class LambdaExecutorManagerService {
  private readonly logger = new Logger(LambdaExecutorManagerService.name);

  constructor(
    private readonly options: Pick<
      LambdaDriverOptions,
      'lambdaRole' | 'resourceTags'
    >,
    private readonly awsClient: LambdaAwsClientService,
    private readonly executorConfiguration: LambdaExecutorConfigurationService,
    private readonly executorCode: LambdaExecutorCodeService,
    private readonly cacheLockService: CacheLockService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async delete(functionName: string): Promise<void> {
    const lambdaClient = await this.awsClient.getLambdaClient();

    try {
      await lambdaClient.send(
        new DeleteFunctionCommand({ FunctionName: functionName }),
      );
    } catch (error) {
      if (!(error instanceof ResourceNotFoundException)) {
        throw error;
      }
    }

    await this.awsClient.clearFunctionCache(functionName);
  }

  // Waits for a build in progress, which would otherwise recreate the Lambda.
  async deleteOnceBuilt(functionName: string): Promise<void> {
    await this.withBuildLock({
      functionName,
      maxRetries: DELETE_LOCK_MAX_RETRIES,
      callback: () => this.delete(functionName),
    });
  }

  async ensureExecutorUpToDate({
    context,
    refreshContext = () => this.refreshFlatApplication(context),
  }: {
    context: LambdaExecutorContext;
    refreshContext?: () => Promise<LambdaExecutorContext | undefined>;
  }): Promise<boolean> {
    if (isExecutorUpToDate(await this.getExecutorState(context))) {
      return true;
    }

    const { functionName } = context.executorDefinition;

    try {
      return await this.withBuildLock({
        functionName,
        maxRetries: BUILD_LOCK_MAX_RETRIES,
        callback: async () => {
          // Refresh the application before re-checking: another process may
          // have rebuilt the SDK layer (and cleared isSdkLayerStale) while we
          // were waiting for the lock, and our request-time snapshot cannot
          // see it. Without this, every queued waiter rebuilds again.
          const refreshedContext = await refreshContext();

          if (!isDefined(refreshedContext)) {
            return false;
          }

          // The cached function can predate a create or update still running
          // on AWS, and Lambda rejects a new update until that one finishes.
          await this.awsClient.clearFunctionCache(functionName);
          await this.waitForExecutorChangeInProgress(functionName);

          const executorState = await this.getExecutorState(refreshedContext);

          if (isExecutorUpToDate(executorState)) {
            return true;
          }

          let isStillNeeded: boolean;

          try {
            await this.upsertExecutor({
              ...refreshedContext,
              ...executorState,
            });
          } finally {
            await this.awsClient.clearFunctionCache(functionName);

            // An uninstall stops waiting for the lock before the longest builds end.
            isStillNeeded = isDefined(await refreshContext());

            if (!isStillNeeded) {
              await this.delete(functionName);
            }
          }

          return isStillNeeded;
        },
      });
    } catch (error) {
      const isLockAcquisitionTimeout =
        error instanceof CacheLockException &&
        error.code === CacheLockExceptionCode.LOCK_ACQUISITION_TIMEOUT;

      if (!isLockAcquisitionTimeout) {
        throw error;
      }

      // Lock wait budget exhausted. If concurrent builds left the executor in
      // a usable state, proceed with the invocation instead of failing it.
      const refreshedContext = await refreshContext();

      if (!isDefined(refreshedContext)) {
        return false;
      }

      if (!isExecutorUpToDate(await this.getExecutorState(refreshedContext))) {
        throw error;
      }

      this.logger.warn(
        `Lock acquisition timed out for ${functionName} but executor is up to date, proceeding`,
      );

      return true;
    }
  }

  private async withBuildLock<TResult>({
    functionName,
    maxRetries,
    callback,
  }: {
    functionName: string;
    maxRetries: number;
    callback: () => Promise<TResult>;
  }): Promise<TResult> {
    return this.cacheLockService.withLock(
      callback,
      `lambda-build:${functionName}`,
      { ttl: BUILD_LOCK_TTL_MS, ms: BUILD_LOCK_RETRY_MS, maxRetries },
    );
  }

  private async refreshFlatApplication(
    context: LambdaExecutorContext,
  ): Promise<LambdaExecutorContext> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(
        context.executorDefinition.workspaceId,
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
    functionName: string,
  ): Promise<void> {
    const configuration = (await this.awsClient.getFunction(functionName))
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

    await this.awsClient.clearFunctionCache(functionName);
  }

  async getExecutorState({
    executorDefinition,
    flatApplication,
    isEgressProxied,
  }: LambdaExecutorContext): Promise<ExecutorState> {
    const lambdaExecutor = await this.awsClient.getFunction(
      executorDefinition.functionName,
    );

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
        executorDefinition,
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
    const { executorDefinition, flatApplication } = context;

    if (!isDefined(lambdaExecutor)) {
      await this.createExecutor(context);
      await this.awsClient.waitFunctionActive(
        executorDefinition.functionName,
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
      await this.executorCode.upload({
        functionName: executorDefinition.functionName,
        codeZip,
      });

      tags = { ...tags, ...this.executorCode.getTags(executorDefinition) };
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
    const { executorDefinition, flatApplication } = context;
    const codeZip = await this.executorCode.buildZip(context);
    const { depsLayerArn, sdkLayerArn } =
      await this.executorConfiguration.ensureLayers(context);

    // SDK layer listed last so it overwrites the stub twenty-client-sdk
    // from the deps layer (later layers take precedence in /opt merge).
    const params: CreateFunctionCommandInput = {
      Code: { ZipFile: codeZip },
      FunctionName: executorDefinition.functionName,
      Layers: [depsLayerArn, sdkLayerArn],
      Handler: 'index.handler',
      Role: this.options.lambdaRole,
      Runtime: LOGIC_FUNCTION_RUNTIME,
      Timeout: EXECUTOR_LAMBDA_TIMEOUT_SECONDS,
      MemorySize: EXECUTOR_LAMBDA_MEMORY_MB,
      EphemeralStorage: { Size: LAMBDA_EPHEMERAL_STORAGE_MB },
      VpcConfig: this.executorConfiguration.buildVpcConfig({
        isEgressProxied: context.isEgressProxied,
      }),
      Tags: {
        ...buildLambdaResourceTags({
          resourceTags: this.options.resourceTags,
          sdkClientCoreChecksum: flatApplication.sdkClientCoreChecksum,
        }),
        ...this.executorCode.getTags(executorDefinition),
      },
    };

    const lambdaClient = await this.awsClient.getLambdaClient();

    await lambdaClient.send(new CreateFunctionCommand(params));
  }
}
