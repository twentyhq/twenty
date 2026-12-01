import * as fs from 'fs/promises';
import { join } from 'path';

import {
  CreateFunctionCommand,
  type CreateFunctionCommandInput,
  DeleteFunctionCommand,
  type GetFunctionCommandOutput,
  ResourceNotFoundException,
  TagResourceCommand,
  UpdateFunctionCodeCommand,
  UpdateFunctionConfigurationCommand,
} from '@aws-sdk/client-lambda';
import { Logger } from '@nestjs/common';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import {
  CacheLockException,
  CacheLockExceptionCode,
} from 'src/engine/core-modules/cache-lock/exceptions/cache-lock.exception';
import {
  BUILD_LOCK_MAX_RETRIES,
  BUILD_LOCK_RETRY_MS,
  BUILD_LOCK_TTL_MS,
  EXECUTOR_LAMBDA_MEMORY_MB,
  EXECUTOR_LAMBDA_TIMEOUT_SECONDS,
  LAMBDA_EPHEMERAL_STORAGE_MB,
  LAMBDA_NO_PREBUILT_BUNDLE_CHECKSUM,
  LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG,
  LAMBDA_SDK_CLIENT_CHECKSUM_TAG,
  PREBUILT_BUNDLE_FILE_NAME,
  PREBUILT_INSTALL_LOCK_MAX_RETRIES,
  PREBUILT_INSTALL_LOCK_RETRY_MS,
  PREBUILT_INSTALL_LOCK_TTL_MS,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { LAMBDA_EXECUTOR_DESCRIPTION_PREFIX } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-executor-description-prefix.constant';
import {
  LogicFunctionExecutionMode,
  LOGIC_FUNCTION_RUNTIME,
} from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { type LambdaDriverOptions } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';
import { type LambdaExecutorReference } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-reference.type';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { type LambdaLayerManagerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-layer-manager.service';
import { buildLambdaResourceTags } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-lambda-resource-tags.util';
import { getLambdaExecutorFunctionName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-executor-function-name.util';
import { copyExecutor } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/copy-executor';
import { getExecutorChecksum } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/get-executor-checksum';
import { createZipFile } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/create-zip-file';
import { TemporaryDirManager } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/temporary-dir-manager';
import { type LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type ExecutableFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/executable-flat-logic-function.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type ExecutorContext = {
  flatLogicFunction: ExecutableFlatLogicFunction;
  flatApplication: FlatApplication;
};

type ExecutorBuildContext = ExecutorContext & {
  executionMode: LogicFunctionExecutionMode;
};

export class LambdaExecutorManagerService {
  private readonly logger = new Logger(LambdaExecutorManagerService.name);

  constructor(
    private readonly options: Pick<
      LambdaDriverOptions,
      'lambdaRole' | 'resourceTags'
    >,
    private readonly awsClient: LambdaAwsClientService,
    private readonly layerManager: LambdaLayerManagerService,
    private readonly cacheLockService: CacheLockService,
    private readonly logicFunctionResourceService: LogicFunctionResourceService,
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

  async buildExecutor(context: ExecutorBuildContext): Promise<void> {
    const { canSkip } = await this.checkBuildStatus(context);

    if (canSkip) {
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
          const refreshedContext = await this.refreshBuildContext(context);

          const { canSkip: canSkipAfterLock, lambdaExecutor } =
            await this.checkBuildStatus(refreshedContext);

          if (canSkipAfterLock) {
            return;
          }

          await this.ensureExecutor({ ...refreshedContext, lambdaExecutor });
          await this.clearLambdaExecutorCache(
            refreshedContext.flatLogicFunction,
          );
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
      const { canSkip: isExecutorUsable } = await this.checkBuildStatus(
        await this.refreshBuildContext(context),
      );

      if (!isExecutorUsable) {
        throw error;
      }

      this.logger.warn(
        `Lock acquisition timed out for ${lockKey} but executor is up to date, proceeding`,
      );
    }
  }

  private async refreshBuildContext(
    context: ExecutorBuildContext,
  ): Promise<ExecutorBuildContext> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(
        context.flatLogicFunction.workspaceId,
        ['flatApplicationMaps'],
      );

    const refreshedFlatApplication =
      flatApplicationMaps.byId[context.flatApplication.id];

    return {
      ...context,
      flatApplication: refreshedFlatApplication ?? context.flatApplication,
    };
  }

  async installPrebuiltBundle(context: ExecutorContext): Promise<void> {
    const { flatLogicFunction, flatApplication } = context;

    if (!isNonEmptyString(flatLogicFunction.checksum)) {
      throw new LogicFunctionException(
        `Cannot install prebuilt bundle for function '${flatLogicFunction.id}' without a checksum`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
      );
    }

    const checksum = flatLogicFunction.checksum;
    const functionName = getLambdaExecutorFunctionName(flatLogicFunction);

    await this.buildExecutor({
      ...context,
      executionMode: LogicFunctionExecutionMode.PREBUILT,
    });

    await this.cacheLockService.withLock(
      async () => {
        if (
          (await this.getInstalledBundleChecksum(flatLogicFunction)) ===
          checksum
        ) {
          return;
        }

        const compiledCode =
          await this.logicFunctionResourceService.getBuiltCode({
            workspaceId: flatLogicFunction.workspaceId,
            applicationUniversalIdentifier: flatApplication.universalIdentifier,
            builtHandlerPath: flatLogicFunction.builtHandlerPath,
          });

        const temporaryDirManager = new TemporaryDirManager();
        const { sourceTemporaryDir, lambdaZipPath } =
          await temporaryDirManager.init();

        try {
          await copyExecutor(sourceTemporaryDir);
          await fs.writeFile(
            join(sourceTemporaryDir, PREBUILT_BUNDLE_FILE_NAME),
            compiledCode,
            'utf8',
          );
          await createZipFile(sourceTemporaryDir, lambdaZipPath);

          const lambdaClient = await this.awsClient.getLambdaClient();

          const updateResult = await lambdaClient.send(
            new UpdateFunctionCodeCommand({
              FunctionName: functionName,
              ZipFile: await fs.readFile(lambdaZipPath),
            }),
          );

          await this.awsClient.waitFunctionUpdated(functionName);

          await lambdaClient.send(
            new UpdateFunctionConfigurationCommand({
              FunctionName: functionName,
              Description: await this.buildExecutorDescription(),
            }),
          );
          await this.awsClient.waitFunctionUpdated(functionName);

          const functionArn = updateResult.FunctionArn;

          if (!isNonEmptyString(functionArn)) {
            throw new LogicFunctionException(
              `UpdateFunctionCode did not return a FunctionArn for '${flatLogicFunction.id}'`,
              LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
            );
          }

          await lambdaClient.send(
            new TagResourceCommand({
              Resource: functionArn,
              Tags: {
                [LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG]: checksum,
              },
            }),
          );

          await this.clearLambdaExecutorCache(flatLogicFunction);
        } catch (error) {
          this.logger.error(
            `Failed to install prebuilt bundle for function ${flatLogicFunction.id}: ${error instanceof Error ? error.message : String(error)}`,
            error instanceof Error ? error.stack : undefined,
          );
          throw error;
        } finally {
          await temporaryDirManager.clean();
        }
      },
      `lambda-install:${functionName}`,
      {
        ttl: PREBUILT_INSTALL_LOCK_TTL_MS,
        ms: PREBUILT_INSTALL_LOCK_RETRY_MS,
        maxRetries: PREBUILT_INSTALL_LOCK_MAX_RETRIES,
      },
    );
  }

  async getInstalledBundleChecksum(
    flatLogicFunction: ExecutableFlatLogicFunction,
  ): Promise<string | null> {
    const lambdaExecutor = await this.getLambdaExecutor(flatLogicFunction);

    if (
      !isDefined(lambdaExecutor) ||
      !(await this.isExecutorCodeCurrent(lambdaExecutor))
    ) {
      return null;
    }

    return this.getPrebuiltBundleChecksum(lambdaExecutor);
  }

  private async buildExecutorDescription(): Promise<string> {
    return `${LAMBDA_EXECUTOR_DESCRIPTION_PREFIX}${await getExecutorChecksum()}`;
  }

  private async isExecutorCodeCurrent(
    lambdaExecutor: Pick<GetFunctionCommandOutput, 'Configuration'>,
  ): Promise<boolean> {
    return (
      lambdaExecutor.Configuration?.Description ===
      (await this.buildExecutorDescription())
    );
  }

  private getPrebuiltBundleChecksum(
    lambdaExecutor: Pick<GetFunctionCommandOutput, 'Tags'>,
  ): string | null {
    const prebuiltBundleChecksum =
      lambdaExecutor.Tags?.[LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG];

    return isDefined(prebuiltBundleChecksum) &&
      prebuiltBundleChecksum !== LAMBDA_NO_PREBUILT_BUNDLE_CHECKSUM
      ? prebuiltBundleChecksum
      : null;
  }

  private hasPrebuiltBundle(
    lambdaExecutor: Pick<GetFunctionCommandOutput, 'Tags'>,
  ) {
    return isDefined(this.getPrebuiltBundleChecksum(lambdaExecutor));
  }

  private async isExecutorCodeStale({
    lambdaExecutor,
    executionMode,
  }: {
    lambdaExecutor: Pick<GetFunctionCommandOutput, 'Configuration' | 'Tags'>;
    executionMode: LogicFunctionExecutionMode;
  }): Promise<boolean> {
    // A prebuilt run reinstalls its bundle with the current executor first.
    if (
      executionMode === LogicFunctionExecutionMode.PREBUILT &&
      this.hasPrebuiltBundle(lambdaExecutor)
    ) {
      return false;
    }

    return !(await this.isExecutorCodeCurrent(lambdaExecutor));
  }

  private async checkBuildStatus(context: ExecutorBuildContext): Promise<{
    canSkip: boolean;
    lambdaExecutor: GetFunctionCommandOutput | undefined;
  }> {
    const { flatApplication, executionMode } = context;
    const lambdaExecutor = await this.getLambdaExecutor(
      context.flatLogicFunction,
    );

    const isActive = lambdaExecutor?.Configuration?.State === 'Active';
    const isOnCurrentRuntime =
      lambdaExecutor?.Configuration?.Runtime === LOGIC_FUNCTION_RUNTIME;

    const canSkip =
      isDefined(lambdaExecutor) &&
      isActive &&
      isOnCurrentRuntime &&
      !(await this.isExecutorCodeStale({ lambdaExecutor, executionMode })) &&
      !flatApplication.isSdkLayerStale &&
      (await this.layerManager.hasExpectedLayers({
        lambdaExecutor,
        flatApplication,
      }));

    return { canSkip, lambdaExecutor };
  }

  private async ensureExecutor({
    flatLogicFunction,
    flatApplication,
    executionMode,
    lambdaExecutor,
  }: ExecutorBuildContext & {
    lambdaExecutor: GetFunctionCommandOutput | undefined;
  }): Promise<void> {
    let depsLayerArn: string;

    try {
      depsLayerArn = await this.layerManager.ensureDepsLayer(flatApplication);
    } catch (error) {
      if (
        error instanceof LogicFunctionException &&
        (error.code ===
          LogicFunctionExceptionCode.LOGIC_FUNCTION_DEPENDENCIES_SIZE_EXCEEDED ||
          error.code === LogicFunctionExceptionCode.LOGIC_FUNCTION_RATE_LIMITED)
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to get dependency layer for function ${flatLogicFunction.id}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new LogicFunctionException(
        `Failed to get dependency layer for function '${flatLogicFunction.id}': ${error instanceof Error ? error.message : 'Unknown error'}`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_LAYER_BUILD_FAILED,
      );
    }

    let sdkLayerArn: string;

    try {
      sdkLayerArn = await this.layerManager.ensureSdkLayer(flatApplication);
    } catch (error) {
      if (
        error instanceof LogicFunctionException &&
        error.code === LogicFunctionExceptionCode.LOGIC_FUNCTION_RATE_LIMITED
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to get SDK layer for function ${flatLogicFunction.id}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new LogicFunctionException(
        `Failed to get SDK layer for function '${flatLogicFunction.id}': ${error instanceof Error ? error.message : 'Unknown error'}`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_LAYER_BUILD_FAILED,
      );
    }

    const { sdkClientCoreChecksum } = flatApplication;
    const functionName = getLambdaExecutorFunctionName(flatLogicFunction);

    if (!isDefined(lambdaExecutor)) {
      await this.createExecutor({
        flatLogicFunction,
        depsLayerArn,
        sdkLayerArn,
        sdkClientCoreChecksum,
      });
      await this.awsClient.waitFunctionActive(functionName);

      return;
    }

    const shouldRedeployExecutorCode = await this.isExecutorCodeStale({
      lambdaExecutor,
      executionMode,
    });
    const functionArn = lambdaExecutor.Configuration?.FunctionArn;

    if (shouldRedeployExecutorCode) {
      if (this.hasPrebuiltBundle(lambdaExecutor)) {
        await this.clearPrebuiltBundleChecksum(functionArn);
      }

      await this.updateExecutorCode(functionName);
      await this.awsClient.waitFunctionUpdated(functionName);
    }

    await this.updateExecutorConfiguration({
      flatLogicFunction,
      depsLayerArn,
      sdkLayerArn,
      description: shouldRedeployExecutorCode
        ? await this.buildExecutorDescription()
        : undefined,
    });
    await this.awsClient.waitFunctionUpdated(functionName);

    if (isDefined(sdkClientCoreChecksum) && isNonEmptyString(functionArn)) {
      const lambdaClient = await this.awsClient.getLambdaClient();

      await lambdaClient.send(
        new TagResourceCommand({
          Resource: functionArn,
          Tags: { [LAMBDA_SDK_CLIENT_CHECKSUM_TAG]: sdkClientCoreChecksum },
        }),
      );
    }
  }

  // Set to none rather than removed: the server role has lambda:TagResource but not lambda:UntagResource.
  private async clearPrebuiltBundleChecksum(
    functionArn: string | undefined,
  ): Promise<void> {
    const lambdaClient = await this.awsClient.getLambdaClient();

    await lambdaClient.send(
      new TagResourceCommand({
        Resource: functionArn,
        Tags: {
          [LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG]:
            LAMBDA_NO_PREBUILT_BUNDLE_CHECKSUM,
        },
      }),
    );
  }

  private async updateExecutorCode(functionName: string): Promise<void> {
    const temporaryDirManager = new TemporaryDirManager();
    const { sourceTemporaryDir, lambdaZipPath } =
      await temporaryDirManager.init();

    try {
      await copyExecutor(sourceTemporaryDir);
      await createZipFile(sourceTemporaryDir, lambdaZipPath);

      const lambdaClient = await this.awsClient.getLambdaClient();

      await lambdaClient.send(
        new UpdateFunctionCodeCommand({
          FunctionName: functionName,
          ZipFile: await fs.readFile(lambdaZipPath),
        }),
      );
    } finally {
      await temporaryDirManager.clean();
    }
  }

  private async updateExecutorConfiguration({
    flatLogicFunction,
    depsLayerArn,
    sdkLayerArn,
    description,
  }: {
    flatLogicFunction: ExecutableFlatLogicFunction;
    depsLayerArn: string;
    sdkLayerArn: string;
    description?: string;
  }): Promise<void> {
    const lambdaClient = await this.awsClient.getLambdaClient();

    await lambdaClient.send(
      new UpdateFunctionConfigurationCommand({
        FunctionName: getLambdaExecutorFunctionName(flatLogicFunction),
        Layers: [depsLayerArn, sdkLayerArn],
        Runtime: LOGIC_FUNCTION_RUNTIME,
        Timeout: EXECUTOR_LAMBDA_TIMEOUT_SECONDS,
        MemorySize: EXECUTOR_LAMBDA_MEMORY_MB,
        Description: description,
      }),
    );
  }

  private async createExecutor({
    flatLogicFunction,
    depsLayerArn,
    sdkLayerArn,
    sdkClientCoreChecksum,
  }: {
    flatLogicFunction: ExecutableFlatLogicFunction;
    depsLayerArn: string;
    sdkLayerArn: string;
    sdkClientCoreChecksum: string | null;
  }): Promise<void> {
    const temporaryDirManager = new TemporaryDirManager();
    const { sourceTemporaryDir, lambdaZipPath } =
      await temporaryDirManager.init();

    try {
      await copyExecutor(sourceTemporaryDir);
      await createZipFile(sourceTemporaryDir, lambdaZipPath);

      // SDK layer listed last so it overwrites the stub twenty-client-sdk
      // from the deps layer (later layers take precedence in /opt merge).
      const params: CreateFunctionCommandInput = {
        Code: {
          ZipFile: await fs.readFile(lambdaZipPath),
        },
        FunctionName: getLambdaExecutorFunctionName(flatLogicFunction),
        Description: await this.buildExecutorDescription(),
        Layers: [depsLayerArn, sdkLayerArn],
        Handler: 'index.handler',
        Role: this.options.lambdaRole,
        Runtime: LOGIC_FUNCTION_RUNTIME,
        Timeout: EXECUTOR_LAMBDA_TIMEOUT_SECONDS,
        MemorySize: EXECUTOR_LAMBDA_MEMORY_MB,
        EphemeralStorage: { Size: LAMBDA_EPHEMERAL_STORAGE_MB },
        Tags: buildLambdaResourceTags({
          resourceTags: this.options.resourceTags,
          sdkClientCoreChecksum,
        }),
      };

      const lambdaClient = await this.awsClient.getLambdaClient();

      await lambdaClient.send(new CreateFunctionCommand(params));
    } finally {
      await temporaryDirManager.clean();
    }
  }
}
