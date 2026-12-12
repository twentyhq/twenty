import {
  InvokeCommand,
  type InvokeCommandOutput,
  LogType,
  ResourceNotFoundException,
  ResourceNotReadyException,
} from '@aws-sdk/client-lambda';
import { Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { NON_PERSISTED_EXECUTOR_NAME_PREFIXES } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/non-persisted-executor-name-prefixes';
import {
  EGRESS_PROXY_URL_ENV_VARIABLE_NAME,
  EXECUTOR_CONFIGURATION_TIMEOUT_IN_SECONDS,
  WARM_UP_INVOKE_TIMEOUT_MS,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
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
import { buildEgressProxyUrl } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-egress-proxy-url.util';
import { importEgressProxyTokenKey } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/import-egress-proxy-token-key.util';
import { HTTP_EGRESS_UNAVAILABLE_ERROR_CODE } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-http-egress-unavailable-response.util';
import { isLambdaRequestTimeout } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-lambda-request-timeout.util';
import { buildLogicFunctionTimeoutResult } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-logic-function-timeout-result.util';
import { getLambdaExecutorFunctionName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-executor-function-name.util';
import { parseLambdaLogResult } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/parse-lambda-log-result.util';
import {
  type LogicFunctionDeleteApplicationResourcesParams,
  type LogicFunctionDriver,
  type LogicFunctionExecuteParams,
  type LogicFunctionExecuteResult,
  type LogicFunctionTranspileParams,
  type LogicFunctionTranspileResult,
  type LogicFunctionEnsureExecutorUpToDateParams,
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
import { HANDLER_NAME_REGEX } from 'src/engine/metadata-modules/logic-function/constants/handler.contant';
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
  private readonly logger = new Logger(LambdaDriver.name);

  private readonly awsClient: LambdaAwsClientService;
  private readonly toolFunctions: LambdaToolFunctionsService;
  private readonly layerManager: LambdaLayerManagerService;
  private readonly executorManager: LambdaExecutorManagerService;
  private readonly logicFunctionResourceService: LogicFunctionResourceService;
  private readonly egressProxyConfig:
    | { url: string; tokenPrivateKey: Promise<CryptoKey> }
    | undefined;

  constructor(options: LambdaDriverOptions) {
    this.logicFunctionResourceService = options.logicFunctionResourceService;
    this.egressProxyConfig = isDefined(options.egressProxyConfig)
      ? {
          url: options.egressProxyConfig.url,
          tokenPrivateKey: this.importEgressProxyTokenPrivateKey(
            options.egressProxyConfig.tokenPrivateKey,
          ),
        }
      : undefined;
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
        options.vpcConfig,
      ),
      new LambdaExecutorCodeService(
        this.awsClient,
        options.logicFunctionResourceService,
      ),
      options.cacheLockService,
      options.workspaceCacheService,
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
    await this.executorManager.delete(flatLogicFunction);
  }

  async deleteApplicationResources({
    workspaceId,
    applicationUniversalIdentifier,
  }: LogicFunctionDeleteApplicationResourcesParams): Promise<void> {
    await this.executorManager.delete({
      id: getWorkflowCodeStepLogicFunctionId({
        workspaceId,
        applicationUniversalIdentifier,
      }),
      executorNamePrefix:
        NON_PERSISTED_EXECUTOR_NAME_PREFIXES.WORKFLOW_CODE_STEP,
    });

    await this.layerManager.deleteSdkLayer({
      workspaceId,
      applicationUniversalIdentifier,
    });
  }

  async ensureExecutorUpToDate({
    flatLogicFunction,
    flatApplication,
    isEgressProxyEnabled,
    shouldCreateExecutor,
  }: LogicFunctionEnsureExecutorUpToDateParams & {
    isEgressProxyEnabled: boolean;
    shouldCreateExecutor?: boolean;
  }): Promise<void> {
    await this.executorManager.ensureExecutorUpToDate(
      {
        flatLogicFunction,
        flatApplication,
        isEgressProxied: this.isEgressProxied(isEgressProxyEnabled),
      },
      { shouldCreateExecutor },
    );
  }

  private isEgressProxied(isEgressProxyEnabled: boolean): boolean {
    return isEgressProxyEnabled && isDefined(this.egressProxyConfig);
  }

  async warmUp({
    flatLogicFunction,
    env,
    secretValues,
  }: LogicFunctionWarmUpParams): Promise<void> {
    // No handlerName: an executor deployed before warm-up support then throws instead of running the handler.
    const warmUpPayload: LambdaDriverWarmUpPayload = {
      isWarmUp: true,
      env: env ?? {},
    };

    try {
      const lambdaClient = await this.awsClient.getLambdaClient();
      const result = await lambdaClient.send(
        new InvokeCommand({
          FunctionName: getLambdaExecutorFunctionName(flatLogicFunction),
          Payload: JSON.stringify(warmUpPayload),
        }),
        { abortSignal: AbortSignal.timeout(WARM_UP_INVOKE_TIMEOUT_MS) },
      );

      if (isDefined(result.FunctionError)) {
        this.logger.warn(
          `Warm-up of function '${flatLogicFunction.id}' failed while loading its bundle: ${redactSecretValues(
            {
              text: result.Payload?.transformToString() ?? result.FunctionError,
              secretValues,
            },
          )}`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Warm-up invoke of function '${flatLogicFunction.id}' failed: ${redactSecretValues(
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
    let currentPhase: LambdaExecutionPhase = LambdaExecutionPhase.BUILD;
    let buildExecutorMs = 0;
    let getBuiltCodeMs = 0;
    let invokeAbortSignal: AbortSignal | undefined;

    try {
      const buildStart = Date.now();

      await this.executorManager.ensureExecutorUpToDate({
        flatLogicFunction,
        flatApplication,
        isEgressProxied,
      });
      buildExecutorMs = Date.now() - buildStart;

      currentPhase = LambdaExecutionPhase.FETCH_CODE;
      const invokeFlowStart = Date.now();

      if (!HANDLER_NAME_REGEX.test(flatLogicFunction.handlerName)) {
        throw new LogicFunctionException(
          `Invalid handlerName "${flatLogicFunction.handlerName}": must be a valid JavaScript identifier or dotted path`,
          LogicFunctionExceptionCode.INVALID_LOGIC_FUNCTION_INPUT,
        );
      }

      const executorPayload: LambdaDriverExecutorPayload = {
        params: payload,
        context,
        env: env ?? {},
        handlerName: flatLogicFunction.handlerName,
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

      // Built per invoke: waiting for an Inactive function can outlast the proxy token.
      const buildPayloadString = async () =>
        JSON.stringify({
          ...executorPayload,
          env: {
            ...executorPayload.env,
            ...(await this.buildEgressProxyEnv({
              flatLogicFunction,
              proxiedOutboundHosts,
              timeoutMs,
            })),
          },
        });
      const functionName = getLambdaExecutorFunctionName(flatLogicFunction);
      const lambdaClient = await this.awsClient.getLambdaClient();
      const invoke = (payloadString: string) => {
        invokeAbortSignal = AbortSignal.timeout(timeoutMs);

        return lambdaClient
          .send(
            new InvokeCommand({
              FunctionName: functionName,
              Payload: payloadString,
              LogType: LogType.Tail,
            }),
            { abortSignal: invokeAbortSignal },
          )
          .catch(async (error) => {
            await this.executorManager.clearLambdaExecutorCache(
              flatLogicFunction,
            );

            throw error;
          });
      };

      let payloadString = await buildPayloadString();

      currentPhase = LambdaExecutionPhase.INVOKE;
      let invokeStart = Date.now();
      let result: InvokeCommandOutput;

      try {
        result = await invoke(payloadString);
      } catch (error) {
        if (!(error instanceof ResourceNotReadyException)) {
          throw error;
        }

        // A VPC function idle for weeks turns Inactive: its first invoke fails while Lambda restores it.
        currentPhase = LambdaExecutionPhase.REACTIVATE;
        await this.awsClient.waitFunctionActive(
          functionName,
          EXECUTOR_CONFIGURATION_TIMEOUT_IN_SECONDS,
        );
        payloadString = await buildPayloadString();
        currentPhase = LambdaExecutionPhase.INVOKE;
        invokeStart = Date.now();
        result = await invoke(payloadString);
      }
      const invokeDurationMs = Date.now() - invokeStart;

      const parsedResult = result.Payload
        ? JSON.parse(result.Payload.transformToString())
        : {};

      const {
        logs,
        initDurationMs,
        billedDurationMs: awsBilledDurationMs,
        reportDurationMs,
        coldStart,
      } = parseLambdaLogResult(result.LogResult);

      const duration = Date.now() - invokeFlowStart;

      this.logger.log(
        `[lambda-timing] fnId=${flatLogicFunction.id} executionMode=${executionMode} totalMs=${Date.now() - buildStart} buildExecutorMs=${buildExecutorMs} getBuiltCodeMs=${getBuiltCodeMs} payloadBytes=${Buffer.byteLength(payloadString, 'utf8')} invokeDurationMs=${invokeDurationMs} reportDurationMs=${reportDurationMs ?? 'n/a'} awsBilledDurationMs=${awsBilledDurationMs ?? 'n/a'} initDurationMs=${initDurationMs ?? 'n/a'} coldStart=${coldStart}`,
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
        const executor = await this.executorManager
          .getLambdaExecutor(flatLogicFunction)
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

  private importEgressProxyTokenPrivateKey(key: string): Promise<CryptoKey> {
    const privateKey = importEgressProxyTokenKey({ key, usage: 'sign' });

    privateKey.catch((error: unknown) =>
      this.logger.error(
        'LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY is not a valid Ed25519 private key',
        error,
      ),
    );

    return privateKey;
  }

  private async buildEgressProxyEnv({
    flatLogicFunction,
    proxiedOutboundHosts,
    timeoutMs,
  }: Pick<LogicFunctionExecuteParams, 'proxiedOutboundHosts'> & {
    flatLogicFunction: Pick<ExecutableFlatLogicFunction, 'id' | 'workspaceId'>;
    timeoutMs: number;
  }): Promise<Record<string, string>> {
    if (
      !isDefined(proxiedOutboundHosts) ||
      !isDefined(this.egressProxyConfig)
    ) {
      return {};
    }

    return {
      [EGRESS_PROXY_URL_ENV_VARIABLE_NAME]: await buildEgressProxyUrl({
        egressProxyUrl: this.egressProxyConfig.url,
        tokenPrivateKey: await this.egressProxyConfig.tokenPrivateKey,
        workspaceId: flatLogicFunction.workspaceId,
        logicFunctionId: flatLogicFunction.id,
        allowedOutboundHosts: proxiedOutboundHosts,
        timeoutMs,
      }),
    };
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
