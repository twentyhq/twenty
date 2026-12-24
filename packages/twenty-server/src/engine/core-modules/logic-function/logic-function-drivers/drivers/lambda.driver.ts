import {
  InvokeCommand,
  LogType,
  ResourceNotFoundException,
} from '@aws-sdk/client-lambda';
import { Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { NON_PERSISTED_EXECUTOR_NAME_PREFIXES } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/non-persisted-executor-name-prefixes';
import {
  EGRESS_PROXY_URL_ENV_VARIABLE_NAME,
  WARM_UP_INVOKE_TIMEOUT_MS,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';
import { LambdaApplicationExecutorService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-application-executor.service';
import { LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { LambdaExecutorCodeService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-code.service';
import { LambdaExecutorConfigurationService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-configuration.service';
import { LambdaExecutorManagerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-manager.service';
import { LambdaLayerManagerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-layer-manager.service';
import { LambdaToolFunctionsService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-tool-functions.service';
import {
  type LambdaDriverExecutorPayload,
  type LambdaDriverOptions,
  type LambdaDriverWarmUpPayload,
  LambdaExecutionPhase,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';
import { HTTP_EGRESS_UNAVAILABLE_ERROR_CODE } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-http-egress-unavailable-response.util';
import { isLambdaRequestTimeout } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-lambda-request-timeout.util';
import { buildLogicFunctionTimeoutResult } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-logic-function-timeout-result.util';
import { getLambdaExecutorFunctionName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-executor-function-name.util';
import { getLogicFunctionLambdaExecutorDefinitionOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-logic-function-lambda-executor-definition-or-throw.util';
import { isMissingLambdaBundleError } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-missing-lambda-bundle-error.util';
import { parseLambdaLogResult } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/parse-lambda-log-result.util';
import {
  type LogicFunctionDeleteApplicationResourcesParams,
  type LogicFunctionDriver,
  type LogicFunctionExecuteParams,
  type LogicFunctionExecuteResult,
  type LogicFunctionTranspileParams,
  type LogicFunctionTranspileResult,
  type LogicFunctionEnsureExecutorUpToDateParams,
  type LogicFunctionWarmUpApplicationParams,
  type LogicFunctionWarmUpParams,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import {
  type BrowserTranspileParams,
  type BrowserTranspileResult,
  type BrowserDependenciesBuildParams,
  type TranspileParams,
  type TranspileResult,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/types/transpile.type';
import { getWorkflowCodeStepLogicFunctionId } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/get-workflow-code-step-logic-function-id.util';
import { type LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
import { type HttpEgressRequest } from 'src/engine/core-modules/tool/tools/http-tool/types/http-egress-request.type';
import { type HttpEgressResponse } from 'src/engine/core-modules/tool/tools/http-tool/types/http-egress-response.type';
import { HANDLER_NAME_REGEX } from 'src/engine/metadata-modules/logic-function/constants/handler.constant';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type ExecutableFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/executable-flat-logic-function.type';
import { isLogicFunctionReadyForPrebuiltInstall } from 'src/engine/metadata-modules/logic-function/utils/is-logic-function-ready-for-prebuilt-install.util';
import { redactSecretValues } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/redact-secret-values.util';

export {
  type LambdaDriverOptions,
  type BuilderLambdaPayload,
  type BuilderLambdaResult,
  type YarnInstallLambdaPayload,
  type YarnInstallLambdaResult,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';

export class LambdaDriver implements LogicFunctionDriver {
  readonly hasApplicationExecutor = true;

  private readonly logger = new Logger(LambdaDriver.name);

  private readonly awsClient: LambdaAwsClientService;
  private readonly toolFunctions: LambdaToolFunctionsService;
  private readonly layerManager: LambdaLayerManagerService;
  private readonly executorManager: LambdaExecutorManagerService;
  private readonly applicationExecutor: LambdaApplicationExecutorService;
  private readonly logicFunctionResourceService: LogicFunctionResourceService;
  private readonly lambdaNetworkService: LambdaNetworkService;

  constructor(options: LambdaDriverOptions) {
    this.logicFunctionResourceService = options.logicFunctionResourceService;
    this.lambdaNetworkService = options.lambdaNetworkService;
    this.awsClient = new LambdaAwsClientService(options);
    this.toolFunctions = new LambdaToolFunctionsService(
      options,
      this.awsClient,
      options.cacheLockService,
      new LambdaAwsClientService(options, 1),
    );
    this.layerManager = new LambdaLayerManagerService(
      options,
      this.awsClient,
      this.toolFunctions,
      options.applicationDependencyFilesService,
      options.sdkClientArchiveService,
      options.cacheLockService,
      options.workspaceCacheService,
      options.coreEntityCacheService,
    );
    this.executorManager = new LambdaExecutorManagerService(
      options,
      this.awsClient,
      new LambdaExecutorConfigurationService(
        this.awsClient,
        this.layerManager,
        options.lambdaNetworkService.getVpcConfig(),
      ),
      new LambdaExecutorCodeService(
        this.awsClient,
        options.logicFunctionResourceService,
      ),
      options.cacheLockService,
      options.workspaceCacheService,
    );
    this.applicationExecutor = new LambdaApplicationExecutorService(
      options,
      this.awsClient,
      this.executorManager,
    );
  }

  async transpile(
    params: LogicFunctionTranspileParams,
  ): Promise<LogicFunctionTranspileResult>;
  async transpile(
    params: BrowserTranspileParams,
  ): Promise<BrowserTranspileResult>;
  async transpile(params: TranspileParams): Promise<TranspileResult>;
  async transpile(params: TranspileParams): Promise<TranspileResult> {
    return this.toolFunctions.transpile(params);
  }

  async buildDependencies(params: BrowserDependenciesBuildParams) {
    return this.toolFunctions.buildDependencies(params);
  }

  async delete(flatLogicFunction: ExecutableFlatLogicFunction): Promise<void> {
    await this.executorManager.delete(
      getLambdaExecutorFunctionName(flatLogicFunction),
    );
  }

  async deleteApplicationResources({
    workspaceId,
    applicationUniversalIdentifier,
  }: LogicFunctionDeleteApplicationResourcesParams): Promise<void> {
    await this.executorManager.delete(
      getLambdaExecutorFunctionName({
        id: getWorkflowCodeStepLogicFunctionId({
          workspaceId,
          applicationUniversalIdentifier,
        }),
        executorNamePrefix:
          NON_PERSISTED_EXECUTOR_NAME_PREFIXES.WORKFLOW_CODE_STEP,
      }),
    );

    await this.layerManager.deleteSdkLayer({
      workspaceId,
      applicationUniversalIdentifier,
    });

    // Last, as waiting for a build in progress can time out.
    await this.applicationExecutor.delete({
      workspaceId,
      applicationUniversalIdentifier,
    });
  }

  async ensureExecutorUpToDate({
    flatLogicFunction,
    flatApplication,
    isEgressProxyEnabled,
  }: LogicFunctionEnsureExecutorUpToDateParams & {
    isEgressProxyEnabled: boolean;
  }): Promise<void> {
    await this.executorManager.ensureExecutorUpToDate({
      context: {
        executorDefinition:
          getLogicFunctionLambdaExecutorDefinitionOrThrow(flatLogicFunction),
        flatApplication,
        isEgressProxied: this.isEgressProxied(isEgressProxyEnabled),
      },
    });
  }

  private isEgressProxied(isEgressProxyEnabled: boolean): boolean {
    return (
      isEgressProxyEnabled &&
      isDefined(this.lambdaNetworkService.getEgressProxyConfig())
    );
  }

  async warmUp({
    flatLogicFunction,
    env,
    secretValues,
    proxiedOutboundHosts,
  }: LogicFunctionWarmUpParams): Promise<void> {
    // No handlerName: an executor deployed before warm-up support then throws instead of running the handler.
    // The proxy token matches the runs': loading the bundle in the VPC can reach the internet only through it.
    await this.invokeWarmUp({
      functionName: getLambdaExecutorFunctionName(flatLogicFunction),
      warmUpPayload: {
        isWarmUp: true,
        env: {
          ...env,
          ...(await this.buildEgressProxyEnv({
            flatLogicFunction,
            proxiedOutboundHosts,
            timeoutMs: WARM_UP_INVOKE_TIMEOUT_MS,
          })),
        },
      },
      secretValues,
    });
  }

  async warmUpApplication(
    params: LogicFunctionWarmUpApplicationParams,
  ): Promise<void> {
    const functionName = await this.applicationExecutor.ensureUpToDate(params);

    if (isDefined(functionName)) {
      await this.invokeWarmUp({
        functionName,
        warmUpPayload: { isWarmUp: true, skipsBundle: true, env: {} },
        secretValues: [],
      });
    }
  }

  async findReplacedLogicFunctions(
    params: LogicFunctionWarmUpApplicationParams,
  ): Promise<ExecutableFlatLogicFunction[]> {
    return this.applicationExecutor.findReplacedLogicFunctions(params);
  }

  private async invokeWarmUp({
    functionName,
    warmUpPayload,
    secretValues,
  }: {
    functionName: string;
    warmUpPayload: LambdaDriverWarmUpPayload;
    secretValues: string[];
  }): Promise<void> {
    try {
      const lambdaClient = await this.awsClient.getLambdaClient();
      const result = await lambdaClient.send(
        new InvokeCommand({
          FunctionName: functionName,
          Payload: JSON.stringify(warmUpPayload),
        }),
        { abortSignal: AbortSignal.timeout(WARM_UP_INVOKE_TIMEOUT_MS) },
      );

      if (isDefined(result.FunctionError)) {
        this.logger.warn(
          `Warm-up of function '${functionName}' failed while loading its bundle: ${redactSecretValues(
            {
              text: result.Payload?.transformToString() ?? result.FunctionError,
              secretValues,
            },
          )}`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Warm-up invoke of function '${functionName}' failed: ${redactSecretValues(
          {
            text: error instanceof Error ? error.message : String(error),
            secretValues,
          },
        )}`,
      );
    }
  }

  async execute({
    flatLogicFunction,
    flatApplication,
    payload,
    context,
    env,
    timeoutMs = 900_000,
    proxiedOutboundHosts,
    isApplicationExecutorEnabled = false,
    handlerName,
  }: LogicFunctionExecuteParams): Promise<LogicFunctionExecuteResult> {
    const { executionMode } = flatLogicFunction;

    if (
      executionMode === LogicFunctionExecutionMode.PREBUILT &&
      !isLogicFunctionReadyForPrebuiltInstall(flatLogicFunction)
    ) {
      throw new LogicFunctionException(
        `Cannot run logic function '${flatLogicFunction.id}' in PREBUILT mode: bundle is not installed`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
      );
    }

    // Decides both the token and the VPC: a function in the VPC reaches the internet only through the proxy.
    const isEgressProxied = this.isEgressProxied(
      isDefined(proxiedOutboundHosts),
    );
    let functionName = getLambdaExecutorFunctionName(flatLogicFunction);
    let currentPhase: LambdaExecutionPhase = LambdaExecutionPhase.BUILD;
    let buildExecutorMs = 0;
    let getBuiltCodeMs = 0;
    let invokeAbortSignal: AbortSignal | undefined;

    try {
      const buildStart = Date.now();
      const applicationRun = isApplicationExecutorEnabled
        ? await this.applicationExecutor.prepareRun({
            flatLogicFunction,
            flatApplication,
            isEgressProxied,
          })
        : undefined;

      if (isDefined(applicationRun)) {
        functionName = applicationRun.functionName;
      } else {
        await this.executorManager.ensureExecutorUpToDate({
          context: {
            executorDefinition:
              getLogicFunctionLambdaExecutorDefinitionOrThrow(
                flatLogicFunction,
              ),
            flatApplication,
            isEgressProxied,
          },
        });
      }

      buildExecutorMs = Date.now() - buildStart;

      currentPhase = LambdaExecutionPhase.FETCH_CODE;
      const invokeFlowStart = Date.now();

      const executorPayload: Omit<LambdaDriverExecutorPayload, 'handlerName'> =
        {
          params: payload,
          context,
          env: env ?? {},
        };

      if (executionMode === LogicFunctionExecutionMode.LIVE) {
        const fetchStart = Date.now();

        executorPayload.code =
          await this.logicFunctionResourceService.getBuiltCode({
            workspaceId: flatLogicFunction.workspaceId,
            applicationUniversalIdentifier: flatApplication.universalIdentifier,
            builtHandlerPath: flatLogicFunction.builtHandlerPath,
          });
        getBuiltCodeMs = Date.now() - fetchStart;
      }

      const invocationParams = {
        flatLogicFunction,
        executorPayload,
        proxiedOutboundHosts,
        timeoutMs,
      };

      currentPhase = LambdaExecutionPhase.INVOKE;
      invokeAbortSignal = AbortSignal.timeout(timeoutMs);

      let invocation = await this.invokeExecutor({
        ...invocationParams,
        functionName,
        bundlePath: applicationRun?.bundlePath,
        handlerName: handlerName ?? flatLogicFunction.handlerName,
        abortSignal: invokeAbortSignal,
      });

      if (isDefined(applicationRun) && invocation.isBundleMissing) {
        currentPhase = LambdaExecutionPhase.BUILD;

        const rebuildStart = Date.now();
        const applicationRetry = await this.applicationExecutor.prepareRetry({
          flatLogicFunction,
          flatApplication,
          isEgressProxied,
        });

        buildExecutorMs += Date.now() - rebuildStart;
        currentPhase = LambdaExecutionPhase.INVOKE;
        invokeAbortSignal = AbortSignal.timeout(timeoutMs);
        invocation = await this.invokeExecutor({
          ...invocationParams,
          functionName,
          bundlePath: applicationRetry.bundlePath,
          handlerName: handlerName ?? applicationRetry.handlerName,
          abortSignal: invokeAbortSignal,
        });

        if (invocation.isBundleMissing) {
          throw new LogicFunctionException(
            `Bundle of function '${flatLogicFunction.id}' is still missing from '${functionName}' after an update`,
            LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
          );
        }
      }

      const { result, parsedResult, payloadBytes, invokeDurationMs } =
        invocation;

      const {
        logs,
        initDurationMs,
        billedDurationMs: awsBilledDurationMs,
        reportDurationMs,
        coldStart,
      } = parseLambdaLogResult(result.LogResult);

      const duration = Date.now() - invokeFlowStart;

      this.logger.log(
        `[lambda-timing] fnId=${flatLogicFunction.id} executor=${functionName} executionMode=${executionMode} totalMs=${Date.now() - buildStart} buildExecutorMs=${buildExecutorMs} getBuiltCodeMs=${getBuiltCodeMs} payloadBytes=${payloadBytes} invokeDurationMs=${invokeDurationMs} reportDurationMs=${reportDurationMs ?? 'n/a'} awsBilledDurationMs=${awsBilledDurationMs ?? 'n/a'} initDurationMs=${initDurationMs ?? 'n/a'} coldStart=${coldStart}`,
      );

      if (result.FunctionError) {
        return {
          data: null,
          duration,
          billedDurationMs: invokeDurationMs,
          status: LogicFunctionExecutionStatus.ERROR,
          error: parsedResult,
          logs,
        };
      }

      return {
        data: parsedResult,
        logs,
        duration,
        billedDurationMs: invokeDurationMs,
        status: LogicFunctionExecutionStatus.SUCCESS,
      };
    } catch (error) {
      const phaseTiming = `phase=${currentPhase} buildMs=${buildExecutorMs} fetchCodeMs=${getBuiltCodeMs}`;

      const isTimeoutError =
        (isDefined(invokeAbortSignal) &&
          isLambdaRequestTimeout(error, invokeAbortSignal)) ||
        (error instanceof Error && error.name === 'TimeoutError');

      if (isTimeoutError && currentPhase === LambdaExecutionPhase.INVOKE) {
        // User-level outcome (function ran too long), not a platform error: return, don't throw.
        this.logger.warn(
          `Logic function '${flatLogicFunction.id}' timed out during invoke [${phaseTiming}]`,
        );

        return buildLogicFunctionTimeoutResult(timeoutMs);
      }

      this.logger.error(
        `Lambda invocation failed for function ${flatLogicFunction.id} [${phaseTiming}]: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );

      if (error instanceof ResourceNotFoundException) {
        throw new LogicFunctionException(
          `Function '${flatLogicFunction.id}' does not exist`,
          LogicFunctionExceptionCode.LOGIC_FUNCTION_NOT_FOUND,
        );
      }

      if (isTimeoutError) {
        // Build/fetch-phase timeouts are platform-side — keep throwing so they reach Sentry.
        const executor = await this.awsClient
          .getFunction(functionName)
          .catch(() => undefined);
        const functionState = executor?.Configuration?.State ?? 'unknown';

        throw new LogicFunctionException(
          `Lambda timed out for function '${flatLogicFunction.id}' during ${currentPhase} (functionState=${functionState}, ${phaseTiming})`,
          LogicFunctionExceptionCode.LOGIC_FUNCTION_EXECUTION_TIMEOUT,
        );
      }

      if (error instanceof LogicFunctionException) {
        throw error;
      }

      throw new LogicFunctionException(
        `Lambda invocation failed for function '${flatLogicFunction.id}' during ${currentPhase}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_PLATFORM_EXECUTION_ERROR,
      );
    }
  }

  private async invokeExecutor({
    functionName,
    bundlePath,
    handlerName,
    flatLogicFunction,
    executorPayload,
    proxiedOutboundHosts,
    timeoutMs,
    abortSignal,
  }: Pick<LogicFunctionExecuteParams, 'proxiedOutboundHosts'> & {
    functionName: string;
    bundlePath: string | undefined;
    handlerName: string;
    flatLogicFunction: Pick<ExecutableFlatLogicFunction, 'id' | 'workspaceId'>;
    executorPayload: Omit<LambdaDriverExecutorPayload, 'handlerName'>;
    timeoutMs: number;
    abortSignal: AbortSignal;
  }) {
    if (!HANDLER_NAME_REGEX.test(handlerName)) {
      throw new LogicFunctionException(
        `Invalid handlerName "${handlerName}": must be a valid JavaScript identifier or dotted path`,
        LogicFunctionExceptionCode.INVALID_LOGIC_FUNCTION_INPUT,
      );
    }

    const payloadString = JSON.stringify({
      ...executorPayload,
      handlerName,
      bundlePath,
      env: {
        ...executorPayload.env,
        ...(await this.buildEgressProxyEnv({
          flatLogicFunction,
          proxiedOutboundHosts,
          timeoutMs,
        })),
      },
    } satisfies LambdaDriverExecutorPayload);
    const lambdaClient = await this.awsClient.getLambdaClient();
    const invokeStart = Date.now();

    const result = await lambdaClient
      .send(
        new InvokeCommand({
          FunctionName: functionName,
          Payload: payloadString,
          LogType: LogType.Tail,
        }),
        { abortSignal },
      )
      .catch(async (error) => {
        await this.awsClient.clearFunctionCache(functionName);

        throw error;
      });
    const invokeDurationMs = Date.now() - invokeStart;
    const parsedResult = result.Payload
      ? JSON.parse(result.Payload.transformToString())
      : {};

    return {
      result,
      parsedResult,
      payloadBytes: Buffer.byteLength(payloadString, 'utf8'),
      invokeDurationMs,
      isBundleMissing:
        isDefined(result.FunctionError) &&
        isDefined(bundlePath) &&
        isMissingLambdaBundleError({ error: parsedResult, bundlePath }),
    };
  }

  private async buildEgressProxyEnv({
    flatLogicFunction,
    proxiedOutboundHosts,
    timeoutMs,
  }: Pick<LogicFunctionExecuteParams, 'proxiedOutboundHosts'> & {
    flatLogicFunction: Pick<ExecutableFlatLogicFunction, 'id' | 'workspaceId'>;
    timeoutMs: number;
  }): Promise<Record<string, string>> {
    if (!isDefined(proxiedOutboundHosts)) {
      return {};
    }

    const egressProxyUrl = await this.lambdaNetworkService.getEgressProxyUrl({
      workspaceId: flatLogicFunction.workspaceId,
      logicFunctionId: flatLogicFunction.id,
      allowedOutboundHosts: proxiedOutboundHosts,
      timeoutMs,
    });

    return isDefined(egressProxyUrl)
      ? { [EGRESS_PROXY_URL_ENV_VARIABLE_NAME]: egressProxyUrl }
      : {};
  }

  async executeHttpRequest(
    request: HttpEgressRequest,
  ): Promise<HttpEgressResponse> {
    const response = await this.toolFunctions.executeHttpRequest(request);

    if (
      response.outcomeDetails.errorCode === HTTP_EGRESS_UNAVAILABLE_ERROR_CODE
    ) {
      this.logger.error(
        `HTTP egress Lambda unavailable for workspace ${request.context.workspaceId}: ${response.outcomeDetails.reason}`,
      );
    }

    return response;
  }
}
