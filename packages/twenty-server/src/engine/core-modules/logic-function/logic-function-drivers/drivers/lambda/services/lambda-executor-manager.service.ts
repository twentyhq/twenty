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
  LAMBDA_EXECUTOR_VERSION,
  LAMBDA_EXECUTOR_VERSION_TAG,
  LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG,
  LAMBDA_SDK_CLIENT_CHECKSUM_TAG,
  PREBUILT_BUNDLE_FILE_NAME,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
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
import { createZipFile } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/create-zip-file';
import { TemporaryDirManager } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/temporary-dir-manager';
import { toPrebuiltBundleInstallException } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/to-prebuilt-bundle-install-exception';
import { type LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type ExecutableFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/executable-flat-logic-function.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type ExecutorBuildContext = {
  flatLogicFunction: ExecutableFlatLogicFunction;
  flatApplication: FlatApplication;
};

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

  async ensureExecutorUpToDate(context: ExecutorBuildContext): Promise<void> {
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
          const refreshedContext = await this.refreshBuildContext(context);
          const executorState = await this.getExecutorState(refreshedContext);

          if (isExecutorUpToDate(executorState)) {
            return;
          }

          await this.updateExecutor({ ...refreshedContext, ...executorState });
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
      const executorState = await this.getExecutorState(
        await this.refreshBuildContext(context),
      );

      if (!isExecutorUpToDate(executorState)) {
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

  private async getExecutorState(
    context: ExecutorBuildContext,
  ): Promise<ExecutorState> {
    const { flatLogicFunction, flatApplication } = context;
    const lambdaExecutor = await this.getLambdaExecutor(flatLogicFunction);

    if (!isDefined(lambdaExecutor)) {
      return { lambdaExecutor, isConfigured: false, isCodeInstalled: false };
    }

    return {
      lambdaExecutor,
      isConfigured:
        lambdaExecutor.Configuration?.State === 'Active' &&
        lambdaExecutor.Configuration?.Runtime === LOGIC_FUNCTION_RUNTIME &&
        !flatApplication.isSdkLayerStale &&
        (await this.layerManager.hasExpectedLayers({
          lambdaExecutor,
          flatApplication,
        })),
      isCodeInstalled: this.isCodeInstalled({
        flatLogicFunction,
        lambdaExecutor,
      }),
    };
  }

  private isCodeInstalled({
    flatLogicFunction,
    lambdaExecutor,
  }: {
    flatLogicFunction: ExecutableFlatLogicFunction;
    lambdaExecutor: Pick<GetFunctionCommandOutput, 'Tags'>;
  }): boolean {
    if (this.isExecutorOutdated(lambdaExecutor)) {
      return false;
    }

    return (
      flatLogicFunction.executionMode !== LogicFunctionExecutionMode.PREBUILT ||
      lambdaExecutor.Tags?.[LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG] ===
        this.getPrebuiltChecksum(flatLogicFunction)
    );
  }

  // A Lambda on a newer executor, left by a newer pod during a rollout, is used as is.
  private isExecutorOutdated(
    lambdaExecutor: Pick<GetFunctionCommandOutput, 'Tags'>,
  ): boolean {
    const deployedVersion = Number(
      lambdaExecutor.Tags?.[LAMBDA_EXECUTOR_VERSION_TAG],
    );

    return (
      !Number.isInteger(deployedVersion) ||
      deployedVersion < LAMBDA_EXECUTOR_VERSION
    );
  }

  private getPrebuiltChecksum(
    flatLogicFunction: ExecutableFlatLogicFunction,
  ): string {
    if (!isNonEmptyString(flatLogicFunction.checksum)) {
      throw new LogicFunctionException(
        `Cannot install prebuilt bundle for function '${flatLogicFunction.id}' without a checksum`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
      );
    }

    return flatLogicFunction.checksum;
  }

  private getCodeTags(
    flatLogicFunction: ExecutableFlatLogicFunction,
  ): Record<string, string> {
    return {
      [LAMBDA_EXECUTOR_VERSION_TAG]: String(LAMBDA_EXECUTOR_VERSION),
      ...(flatLogicFunction.executionMode ===
        LogicFunctionExecutionMode.PREBUILT && {
        [LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG]:
          this.getPrebuiltChecksum(flatLogicFunction),
      }),
    };
  }

  private async updateExecutor({
    flatLogicFunction,
    flatApplication,
    lambdaExecutor,
    isConfigured,
    isCodeInstalled,
  }: ExecutorBuildContext & ExecutorState): Promise<void> {
    const functionName = getLambdaExecutorFunctionName(flatLogicFunction);

    if (!isDefined(lambdaExecutor)) {
      await this.createExecutor({ flatLogicFunction, flatApplication });
      await this.awsClient.waitFunctionActive(functionName);

      return;
    }

    const codeZip = isCodeInstalled
      ? undefined
      : await this.buildCodeZip({ flatLogicFunction, flatApplication });
    const lambdaClient = await this.awsClient.getLambdaClient();
    let tags: Record<string, string> = {};

    if (!isConfigured) {
      await this.updateExecutorConfiguration({
        flatLogicFunction,
        ...(await this.ensureLayers({ flatLogicFunction, flatApplication })),
      });
      await this.awsClient.waitFunctionUpdated(functionName);

      if (isDefined(flatApplication.sdkClientCoreChecksum)) {
        tags[LAMBDA_SDK_CLIENT_CHECKSUM_TAG] =
          flatApplication.sdkClientCoreChecksum;
      }
    }

    if (isDefined(codeZip)) {
      await lambdaClient.send(
        new UpdateFunctionCodeCommand({
          FunctionName: functionName,
          ZipFile: codeZip,
        }),
      );
      await this.awsClient.waitFunctionUpdated(functionName);

      tags = { ...tags, ...this.getCodeTags(flatLogicFunction) };
    }

    if (Object.keys(tags).length > 0) {
      await lambdaClient.send(
        new TagResourceCommand({
          Resource: lambdaExecutor.Configuration?.FunctionArn,
          Tags: tags,
        }),
      );
    }
  }

  private async buildCodeZip({
    flatLogicFunction,
    flatApplication,
  }: ExecutorBuildContext): Promise<Uint8Array> {
    const temporaryDirManager = new TemporaryDirManager();
    const { sourceTemporaryDir, lambdaZipPath } =
      await temporaryDirManager.init();

    try {
      await copyExecutor(sourceTemporaryDir);

      if (
        flatLogicFunction.executionMode === LogicFunctionExecutionMode.PREBUILT
      ) {
        const bundle = await this.logicFunctionResourceService
          .getBuiltCode({
            workspaceId: flatLogicFunction.workspaceId,
            applicationUniversalIdentifier: flatApplication.universalIdentifier,
            builtHandlerPath: flatLogicFunction.builtHandlerPath,
          })
          .catch((error) => {
            throw toPrebuiltBundleInstallException({
              error,
              flatLogicFunction,
            });
          });

        await fs.writeFile(
          join(sourceTemporaryDir, PREBUILT_BUNDLE_FILE_NAME),
          bundle,
          'utf8',
        );
      }

      await createZipFile(sourceTemporaryDir, lambdaZipPath);

      return await fs.readFile(lambdaZipPath);
    } finally {
      await temporaryDirManager.clean();
    }
  }

  private async ensureLayers({
    flatLogicFunction,
    flatApplication,
  }: ExecutorBuildContext): Promise<{
    depsLayerArn: string;
    sdkLayerArn: string;
  }> {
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

    return { depsLayerArn, sdkLayerArn };
  }

  private async updateExecutorConfiguration({
    flatLogicFunction,
    depsLayerArn,
    sdkLayerArn,
  }: {
    flatLogicFunction: ExecutableFlatLogicFunction;
    depsLayerArn: string;
    sdkLayerArn: string;
  }): Promise<void> {
    const lambdaClient = await this.awsClient.getLambdaClient();

    await lambdaClient.send(
      new UpdateFunctionConfigurationCommand({
        FunctionName: getLambdaExecutorFunctionName(flatLogicFunction),
        Layers: [depsLayerArn, sdkLayerArn],
        Runtime: LOGIC_FUNCTION_RUNTIME,
        Timeout: EXECUTOR_LAMBDA_TIMEOUT_SECONDS,
        MemorySize: EXECUTOR_LAMBDA_MEMORY_MB,
      }),
    );
  }

  private async createExecutor(context: ExecutorBuildContext): Promise<void> {
    const { flatLogicFunction, flatApplication } = context;
    const codeZip = await this.buildCodeZip(context);
    const { depsLayerArn, sdkLayerArn } = await this.ensureLayers(context);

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
      MemorySize: EXECUTOR_LAMBDA_MEMORY_MB,
      EphemeralStorage: { Size: LAMBDA_EPHEMERAL_STORAGE_MB },
      Tags: {
        ...buildLambdaResourceTags({
          resourceTags: this.options.resourceTags,
          sdkClientCoreChecksum: flatApplication.sdkClientCoreChecksum,
        }),
        ...this.getCodeTags(flatLogicFunction),
      },
    };

    const lambdaClient = await this.awsClient.getLambdaClient();

    await lambdaClient.send(new CreateFunctionCommand(params));
  }
}
