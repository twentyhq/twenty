import {
  CreateFunctionCommand,
  type CreateFunctionCommandInput,
  InvokeCommand,
  type InvokeCommandOutput,
  LogType,
  PublishLayerVersionCommand,
  TenantIsolationMode,
  UpdateFunctionConfigurationCommand,
} from '@aws-sdk/client-lambda';
import { msg } from '@lingui/core/macro';
import { Logger } from '@nestjs/common';
import { isNonEmptyString } from '@sniptt/guards';
import * as fs from 'fs/promises';
import { join } from 'path';
import { FRONT_COMPONENT_BUILDER_MAX_PAYLOAD_BYTES } from 'src/engine/metadata-modules/ai/ai-front-component/constants/front-component-builder-max-payload-bytes.constant';
import { setTimeout } from 'timers/promises';
import { gzipSync } from 'zlib';
import { isDefined } from 'twenty-shared/utils';

import { YARN_ENGINE_DIRNAME } from 'src/engine/core-modules/application/application-package/constants/yarn-engine-dirname';
import { type CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { FILE_TEXT_EXTRACTION_TIMEOUT_SECONDS } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-timeout-seconds.constant';
import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/file-text-extraction/exceptions/file-text-extraction.exception';
import { type FileTextExtractionHandlerPayload } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-payload.type';
import { type FileTextExtractionHandlerResult } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-result.type';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { buildFileTextExtractionHandlerBundleOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/build-file-text-extraction-handler-bundle-or-throw.util';
import { getFileTextPartOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/get-file-text-part-or-throw.util';
import { COMMON_LAYER_DEPENDENCIES_DIRNAME } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/common-layer-dependencies-dirname';
import { FILE_TEXT_EXTRACTOR_FUNCTION_NAME_PREFIX } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/file-text-extractor-function-name-prefix.constant';
import { FILE_TEXT_EXTRACTOR_LAMBDA_INVOKE_TIMEOUT_MS } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/file-text-extractor-lambda-invoke-timeout-ms.constant';
import { FILE_TEXT_EXTRACTOR_LAMBDA_MEMORY_MB } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/file-text-extractor-lambda-memory-mb.constant';
import { LOGIC_FUNCTION_RUNTIME } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import {
  BUILD_LOCK_MAX_RETRIES,
  BUILD_LOCK_RETRY_MS,
  BUILD_LOCK_TTL_MS,
  BUILDER_FUNCTION_NAME_PREFIX,
  BUILDER_HANDLER_PATH,
  BUILDER_LAMBDA_MEMORY_MB,
  BUILDER_LAMBDA_TIMEOUT_SECONDS,
  COMMON_LAYER_NAME_PREFIX,
  HTTP_EGRESS_FUNCTION_NAME_PREFIX,
  HTTP_EGRESS_LAMBDA_INVOKE_OVERHEAD_MS,
  HTTP_EGRESS_LAMBDA_MAX_INVOKE_ATTEMPTS,
  HTTP_EGRESS_LAMBDA_MAX_INVOKE_PAYLOAD_BYTES,
  HTTP_EGRESS_LAMBDA_MAX_PAYLOAD_SIZE_BYTES,
  HTTP_EGRESS_LAMBDA_MEMORY_MB,
  HTTP_EGRESS_LAMBDA_RATE_LIMIT_RETRY_DELAY_MS,
  HTTP_EGRESS_LAMBDA_TIMEOUT_SECONDS,
  LAMBDA_EPHEMERAL_STORAGE_MB,
  PACKAGE_REGISTRY_HOSTS,
  YARN_INSTALL_FUNCTION_NAME_PREFIX,
  YARN_INSTALL_HANDLER_PATH,
  YARN_INSTALL_LAMBDA_MEMORY_MB,
  YARN_INSTALL_LAMBDA_TIMEOUT_SECONDS,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import {
  SDK_CLIENT_GENERATOR_FUNCTION_NAME_PREFIX,
  SDK_CLIENT_GENERATOR_LAMBDA_INVOKE_TIMEOUT_MS,
  SDK_CLIENT_GENERATOR_LAMBDA_MAX_PAYLOAD_BYTES,
  SDK_CLIENT_GENERATOR_LAMBDA_MEMORY_MB,
  SDK_CLIENT_GENERATOR_LAMBDA_TIMEOUT_SECONDS,
  SDK_CLIENT_PACKAGE_TEMPLATE_DIRNAME_IN_FUNCTION,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/sdk-client-generation-lambda.constant';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import {
  type BuilderLambdaPayload,
  type BuilderLambdaResult,
  type LambdaDriverOptions,
  type LambdaVpcConfig,
  type YarnInstallLambdaPayload,
  type YarnInstallLambdaResult,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';
import {
  type SdkClientGenerationLambdaPayload,
  type SdkClientGenerationLambdaFailureCode,
  type SdkClientGenerationLambdaResult,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/sdk-client-generation-lambda.type';
import { isLambdaRequestTimeout } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-lambda-request-timeout.util';
import { buildHttpEgressHandlerBundle } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-http-egress-handler-bundle.util';
import { buildHttpEgressRequestTooLargeResponse } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-http-egress-request-too-large-response.util';
import { buildHttpEgressUnavailableResponse } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-http-egress-unavailable-response.util';
import { buildSdkClientGenerationHandlerBundle } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-sdk-client-generation-handler-bundle.util';
import { getLambdaFunctionErrorCode } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-function-error-code.util';
import { buildYarnInstallFailureException } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-yarn-install-failure-exception.util';
import { computeHashedLambdaResourceName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/compute-hashed-lambda-resource-name.util';
import { getBucketSpecificUploadHostOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-bucket-specific-upload-host-or-throw.util';
import { getLambdaVpcNameContents } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-vpc-name-contents.util';
import {
  type LogicFunctionTranspileParams,
  type LogicFunctionTranspileResult,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import {
  type BrowserDependenciesBuildParams,
  type BrowserTranspileParams,
  type BrowserTranspileResult,
  type TranspileParams,
  type TranspileResult,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/types/transpile.type';
import { copyBuilder } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/copy-builder';
import { copyCommonLayerDependencies } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/copy-common-layer-dependencies';
import { copyYarnInstall } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/copy-yarn-install';
import { createZipFile } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/create-zip-file';
import { TemporaryDirManager } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/temporary-dir-manager';
import {
  SdkClientException,
  SdkClientExceptionCode,
} from 'src/engine/core-modules/sdk-client/exceptions/sdk-client.exception';
import { computeSdkClientPackageTemplateFingerprint } from 'src/engine/core-modules/sdk-client/utils/compute-sdk-client-package-template-fingerprint.util';
import { type SdkClientArchiveContent } from 'src/engine/core-modules/sdk-client/types/sdk-client-archive-content.type';
import { copySdkClientPackageTemplate } from 'src/engine/core-modules/sdk-client/utils/copy-sdk-client-package-template.util';
import { type HttpEgressRequest } from 'src/engine/core-modules/tool/tools/http-tool/types/http-egress-request.type';
import { type HttpEgressResponse } from 'src/engine/core-modules/tool/tools/http-tool/types/http-egress-response.type';
import { frontComponentBuildResultSchema } from 'src/engine/metadata-modules/ai/ai-front-component/schemas/front-component-build-result.schema';
import { frontComponentDependenciesBuildResultSchema } from 'src/engine/metadata-modules/ai/ai-front-component/schemas/front-component-dependencies-build-result.schema';
import { type FrontComponentBuilderRequest } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-builder-request.type';
import { copyFrontComponentBuilder } from 'src/engine/metadata-modules/ai/ai-front-component/utils/copy-front-component-builder.util';
import { getFrontComponentBuilderName } from 'src/engine/metadata-modules/ai/ai-front-component/utils/get-front-component-builder-name.util';
import {
  FrontComponentException,
  FrontComponentExceptionCode,
} from 'src/engine/metadata-modules/front-component/front-component.exception';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

export class LambdaToolFunctionsService {
  private readonly logger = new Logger(LambdaToolFunctionsService.name);
  private commonLayerName: string | undefined;
  private yarnInstallFunctionName: string | undefined;
  private builderFunctionName: string | undefined;
  private httpEgressFunction:
    | { functionName: string; handlerCode: string }
    | undefined;
  private sdkClientGeneratorFunctionPromise:
    | Promise<{ functionName: string; handlerCode: string }>
    | undefined;
  private fileTextExtractorFunctionPromise:
    | Promise<{ functionName: string; handlerCode: string }>
    | undefined;
  private readonly systemFunctionVpcConfig: LambdaVpcConfig | undefined;

  constructor(
    private readonly options: Pick<
      LambdaDriverOptions,
      | 'lambdaRole'
      | 'layerBucket'
      | 'resourceNamespace'
      | 'resourceTags'
      | 'lambdaNetworkService'
    >,
    private readonly awsClient: LambdaAwsClientService,
    private readonly cacheLockService: CacheLockService,
    // Retrying an invoke that may already have run would send a user's request twice.
    private readonly httpEgressAwsClient: LambdaAwsClientService,
  ) {
    // Same rule as logic functions: the VPC settings only apply once the egress proxy is configured.
    this.systemFunctionVpcConfig = isDefined(
      options.lambdaNetworkService.getEgressProxyConfig(),
    )
      ? options.lambdaNetworkService.getVpcConfig()
      : undefined;
  }

  async transpile(
    params: LogicFunctionTranspileParams,
  ): Promise<LogicFunctionTranspileResult>;
  async transpile(
    params: BrowserTranspileParams,
  ): Promise<BrowserTranspileResult>;
  async transpile(params: TranspileParams): Promise<TranspileResult>;
  async transpile(params: TranspileParams): Promise<TranspileResult> {
    if (params.targetRuntime === 'browser') {
      const { targetRuntime: _targetRuntime, ...request } = params;
      return frontComponentBuildResultSchema.parse(
        await this.invokeBrowserBuilder({ ...request, action: 'transpile' }),
      );
    }
    await this.ensureBuilderLambdaExists();

    const lambdaClient = await this.awsClient.getLambdaClient();
    const builderFunctionName = await this.getBuilderFunctionName();

    const payload: BuilderLambdaPayload = {
      action: 'transpile',
      ...params,
    };

    const result = await lambdaClient
      .send(
        new InvokeCommand({
          FunctionName: builderFunctionName,
          Payload: JSON.stringify(payload),
          LogType: LogType.Tail,
        }),
        {
          abortSignal: AbortSignal.timeout(
            BUILDER_LAMBDA_TIMEOUT_SECONDS * 1000,
          ),
        },
      )
      .catch(async (error) => {
        await this.awsClient.clearFunctionCache(builderFunctionName);

        throw error;
      });

    if (result.FunctionError) {
      const parsedResult = result.Payload
        ? JSON.parse(result.Payload.transformToString())
        : {};

      const userCompilationErrorRegex = /^Build failed with \d+ error/;

      const isUserCompilationError =
        isNonEmptyString(parsedResult?.errorMessage) &&
        userCompilationErrorRegex.test(parsedResult.errorMessage);

      if (isUserCompilationError) {
        throw new LogicFunctionException(
          `Function code compilation failed: ${parsedResult.errorMessage}`,
          LogicFunctionExceptionCode.LOGIC_FUNCTION_COMPILATION_FAILED,
        );
      }

      throw new LogicFunctionException(
        `Builder Lambda failed: ${JSON.stringify(parsedResult)}`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_CREATE_FAILED,
      );
    }

    const parsedResult: BuilderLambdaResult = result.Payload
      ? JSON.parse(result.Payload.transformToString())
      : {};

    if (!parsedResult.builtCode) {
      throw new Error('Builder Lambda did not return builtCode');
    }

    return { builtCode: parsedResult.builtCode };
  }

  async buildDependencies({
    targetRuntime: _targetRuntime,
    ...request
  }: BrowserDependenciesBuildParams) {
    return frontComponentDependenciesBuildResultSchema.parse(
      await this.invokeBrowserBuilder({
        ...request,
        action: 'buildDependencies',
      }),
    );
  }

  private async invokeBrowserBuilder({
    workspaceId,
    ...input
  }: FrontComponentBuilderRequest & { workspaceId: string }): Promise<unknown> {
    const isDependenciesBuild = input.action === 'buildDependencies';
    const vpcConfig = this.systemFunctionVpcConfig;
    const payload = JSON.stringify(
      isDependenciesBuild
        ? {
            ...input,
            egressProxyUrl:
              await this.options.lambdaNetworkService.getEgressProxyUrl({
                workspaceId,
                // The proxy only logs this claim, so a system Lambda puts its name there.
                logicFunctionId: 'twenty-front-component-dependencies',
                allowedOutboundHosts: PACKAGE_REGISTRY_HOSTS,
                timeoutMs: YARN_INSTALL_LAMBDA_TIMEOUT_SECONDS * 1_000,
              }),
          }
        : input,
    );
    if (
      Buffer.byteLength(payload) > FRONT_COMPONENT_BUILDER_MAX_PAYLOAD_BYTES
    ) {
      throw new FrontComponentException(
        'Frontend component builder request exceeds the 6 MiB limit. Reduce the app dependencies or generated SDK size.',
        FrontComponentExceptionCode.INVALID_FRONT_COMPONENT_INPUT,
        {
          userFriendlyMessage: msg`Frontend component builder request exceeds the 6 MiB limit. Reduce the app dependencies or generated SDK size.`,
        },
      );
    }
    const functionName = await getFrontComponentBuilderName({
      workspaceId,
      namespace: this.options.resourceNamespace,
      action: input.action,
      vpcConfig,
    });
    const timeoutSeconds = isDependenciesBuild
      ? YARN_INSTALL_LAMBDA_TIMEOUT_SECONDS
      : BUILDER_LAMBDA_TIMEOUT_SECONDS;
    await this.ensureBuildToolLambdaIsActive({
      functionName,
      memoryMb: isDependenciesBuild
        ? YARN_INSTALL_LAMBDA_MEMORY_MB
        : BUILDER_LAMBDA_MEMORY_MB,
      timeoutSeconds,
      vpcConfig,
      copyFiles: async (directory) => {
        await copyFrontComponentBuilder(directory);
        if (isDependenciesBuild) {
          await fs.cp(YARN_ENGINE_DIRNAME, join(directory, 'yarn-engine'), {
            recursive: true,
          });
        }
      },
    });
    const lambdaClient = await this.awsClient.getLambdaClient();
    const result = await lambdaClient.send(
      new InvokeCommand({
        FunctionName: functionName,
        Payload: payload,
      }),
      { abortSignal: AbortSignal.timeout(timeoutSeconds * 1000) },
    );
    if (result.FunctionError || !isDefined(result.Payload)) {
      throw new FrontComponentException(
        'Frontend component builder Lambda failed.',
        FrontComponentExceptionCode.FRONT_COMPONENT_CREATE_FAILED,
      );
    }
    return JSON.parse(result.Payload.transformToString());
  }

  async executeHttpRequest(
    request: HttpEgressRequest,
  ): Promise<HttpEgressResponse> {
    const startedAt = Date.now();
    const lambdaRequest: HttpEgressRequest = {
      ...request,
      limits: {
        ...request.limits,
        maxPayloadSizeBytes: Math.min(
          request.limits.maxPayloadSizeBytes,
          HTTP_EGRESS_LAMBDA_MAX_PAYLOAD_SIZE_BYTES,
        ),
      },
    };

    const payload = JSON.stringify(lambdaRequest);

    if (
      Buffer.byteLength(payload) > HTTP_EGRESS_LAMBDA_MAX_INVOKE_PAYLOAD_BYTES
    ) {
      return buildHttpEgressRequestTooLargeResponse(startedAt);
    }

    let functionName: string | undefined;
    let result: InvokeCommandOutput;

    try {
      functionName = await this.ensureHttpEgressLambdaIsActive();
      result = await this.invokeHttpEgressLambda({
        functionName,
        payload,
        abortSignal: AbortSignal.timeout(
          request.limits.timeoutMs + HTTP_EGRESS_LAMBDA_INVOKE_OVERHEAD_MS,
        ),
      });
    } catch (error) {
      if (isDefined(functionName)) {
        await this.awsClient.clearFunctionCache(functionName);
      }

      // A request timeout comes back from the Lambda in time, so the client giving up means the invoke itself stalled.
      return buildHttpEgressUnavailableResponse({
        request,
        startedAt,
        isTimeout: false,
        reason: error instanceof Error ? error.message : String(error),
      });
    }

    const resultPayload = result.Payload?.transformToString();

    if (isDefined(result.FunctionError) || !isNonEmptyString(resultPayload)) {
      return buildHttpEgressUnavailableResponse({
        request,
        startedAt,
        isTimeout: resultPayload?.includes('Task timed out') ?? false,
        reason: resultPayload ?? result.FunctionError,
      });
    }

    return JSON.parse(resultPayload) as HttpEgressResponse;
  }

  private async invokeHttpEgressLambda({
    functionName,
    payload,
    abortSignal,
    attempt = 1,
  }: {
    functionName: string;
    payload: string;
    abortSignal: AbortSignal;
    attempt?: number;
  }): Promise<InvokeCommandOutput> {
    const lambdaClient = await this.httpEgressAwsClient.getLambdaClient();

    try {
      return await lambdaClient.send(
        new InvokeCommand({ FunctionName: functionName, Payload: payload }),
        { abortSignal },
      );
    } catch (error) {
      // A rate-limited invoke never ran, so it is the only failure that can be retried without sending the request twice.
      const isRateLimited =
        error instanceof LogicFunctionException &&
        error.code === LogicFunctionExceptionCode.LOGIC_FUNCTION_RATE_LIMITED;

      if (!isRateLimited || attempt >= HTTP_EGRESS_LAMBDA_MAX_INVOKE_ATTEMPTS) {
        throw error;
      }

      await setTimeout(
        attempt * HTTP_EGRESS_LAMBDA_RATE_LIMIT_RETRY_DELAY_MS,
        undefined,
        { signal: abortSignal },
      );

      return this.invokeHttpEgressLambda({
        functionName,
        payload,
        abortSignal,
        attempt: attempt + 1,
      });
    }
  }

  async generateSdkClientArchive({
    schema,
    content,
  }: {
    schema: string;
    content: SdkClientArchiveContent;
  }): Promise<Buffer> {
    const payload: SdkClientGenerationLambdaPayload = {
      gzippedSchema: gzipSync(schema).toString('base64'),
      content,
    };
    const serializedPayload = JSON.stringify(payload);

    const outcome =
      Buffer.byteLength(serializedPayload) >
      SDK_CLIENT_GENERATOR_LAMBDA_MAX_PAYLOAD_BYTES
        ? { failureCode: 'SCHEMA_TOO_LARGE' as const }
        : await this.runSdkClientGenerator(serializedPayload);

    if ('failureCode' in outcome) {
      throw new SdkClientException(
        `SDK client generation Lambda failed: ${outcome.failureCode}`,
        SdkClientExceptionCode.GENERATION_FAILED,
        { failureCode: outcome.failureCode },
      );
    }

    return outcome.archive;
  }

  // Callers show the failure to users: AWS errors carry account, role and
  // function ARNs, and the function's own errors can quote schema text.
  private async runSdkClientGenerator(
    serializedPayload: string,
  ): Promise<
    { archive: Buffer } | { failureCode: SdkClientGenerationLambdaFailureCode }
  > {
    let functionName: string | undefined;
    let abortSignal: AbortSignal | undefined;

    try {
      functionName = await this.ensureSdkClientGeneratorLambdaIsActive();

      const lambdaClient = await this.awsClient.getLambdaClient();

      abortSignal = AbortSignal.timeout(
        SDK_CLIENT_GENERATOR_LAMBDA_INVOKE_TIMEOUT_MS,
      );
      const result = await lambdaClient.send(
        new InvokeCommand({
          FunctionName: functionName,
          Payload: serializedPayload,
        }),
        { abortSignal },
      );

      if (isDefined(result.FunctionError) || !isDefined(result.Payload)) {
        return {
          failureCode: getLambdaFunctionErrorCode({
            functionError: result.FunctionError,
            payload: result.Payload?.transformToString(),
          }),
        };
      }

      const generationResult: SdkClientGenerationLambdaResult = JSON.parse(
        result.Payload.transformToString(),
      );

      return generationResult.success
        ? { archive: Buffer.from(generationResult.archive, 'base64') }
        : { failureCode: generationResult.errorCode };
    } catch (error) {
      this.logger.error(
        `SDK client generator Lambda failed: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );

      if (isDefined(functionName)) {
        await this.awsClient.clearFunctionCache(functionName);
      }

      if (error instanceof SyntaxError) {
        return { failureCode: 'INVALID_RESPONSE' };
      }

      return {
        failureCode:
          isDefined(abortSignal) && isLambdaRequestTimeout(error, abortSignal)
            ? 'TIMED_OUT'
            : 'INVOKE_FAILED',
      };
    }
  }

  private async ensureSdkClientGeneratorLambdaIsActive(): Promise<string> {
    const { functionName, handlerCode } =
      await this.getSdkClientGeneratorFunction();

    await this.ensureBuildToolLambdaIsActive({
      functionName,
      memoryMb: SDK_CLIENT_GENERATOR_LAMBDA_MEMORY_MB,
      timeoutSeconds: SDK_CLIENT_GENERATOR_LAMBDA_TIMEOUT_SECONDS,
      vpcConfig: this.systemFunctionVpcConfig,
      copyFiles: async (directory) => {
        await fs.writeFile(join(directory, 'index.js'), handlerCode);
        await copySdkClientPackageTemplate(
          join(directory, SDK_CLIENT_PACKAGE_TEMPLATE_DIRNAME_IN_FUNCTION),
        );
      },
    });

    return functionName;
  }

  private async ensureHttpEgressLambdaIsActive(): Promise<string> {
    const { functionName, handlerCode } = await this.getHttpEgressFunction();

    await this.ensureBuildToolLambdaIsActive({
      functionName,
      memoryMb: HTTP_EGRESS_LAMBDA_MEMORY_MB,
      timeoutSeconds: HTTP_EGRESS_LAMBDA_TIMEOUT_SECONDS,
      copyFiles: async (directory) => {
        await fs.writeFile(join(directory, 'index.js'), handlerCode);
      },
      withCommonLayer: false,
    });

    return functionName;
  }

  async extractFileTextPart({
    workspaceId,
    ...payload
  }: Omit<FileTextExtractionHandlerPayload, 'egressProxyUrl'> & {
    workspaceId: string;
  }): Promise<FileTextPart> {
    const handlerPayload: FileTextExtractionHandlerPayload = {
      ...payload,
      ...(payload.source.type === 'presignedUrl' && {
        egressProxyUrl:
          await this.options.lambdaNetworkService.getEgressProxyUrl({
            workspaceId,
            logicFunctionId: FILE_TEXT_EXTRACTOR_FUNCTION_NAME_PREFIX,
            allowedOutboundHosts: [
              new URL(payload.source.presignedUrl).hostname,
            ],
            timeoutMs: FILE_TEXT_EXTRACTION_TIMEOUT_SECONDS * 1_000,
          }),
      }),
    };

    const functionName = await this.ensureFileTextExtractorLambdaIsActive();
    const lambdaClient = await this.awsClient.getLambdaClient();
    const abortSignal = AbortSignal.timeout(
      FILE_TEXT_EXTRACTOR_LAMBDA_INVOKE_TIMEOUT_MS,
    );

    // AWS errors carry account, role and function ARNs, and the model reads the exception message
    const result = await lambdaClient
      .send(
        new InvokeCommand({
          FunctionName: functionName,
          Payload: JSON.stringify(handlerPayload),
          TenantId: workspaceId,
        }),
        { abortSignal },
      )
      .catch(async (error) => {
        this.logger.error(
          `File text extractor Lambda could not be invoked: ${error instanceof Error ? error.message : String(error)}`,
        );
        await this.awsClient.clearFunctionCache(functionName);

        throw new FileTextExtractionException(
          'The file text extractor could not be reached',
          isLambdaRequestTimeout(error, abortSignal)
            ? FileTextExtractionExceptionCode.TIMED_OUT
            : FileTextExtractionExceptionCode.EXTRACTION_FAILED,
        );
      });

    if (isDefined(result.FunctionError) || !isDefined(result.Payload)) {
      const errorCode = getLambdaFunctionErrorCode({
        functionError: result.FunctionError,
        payload: result.Payload?.transformToString(),
      });

      throw new FileTextExtractionException(
        `The file text extractor failed: ${errorCode}`,
        errorCode === 'TIMED_OUT'
          ? FileTextExtractionExceptionCode.TIMED_OUT
          : FileTextExtractionExceptionCode.EXTRACTION_FAILED,
      );
    }

    const handlerResult: FileTextExtractionHandlerResult = JSON.parse(
      result.Payload.transformToString(),
    );

    return getFileTextPartOrThrow(handlerResult);
  }

  private async ensureFileTextExtractorLambdaIsActive(): Promise<string> {
    const { functionName, handlerCode } =
      await this.getFileTextExtractorFunction();

    await this.ensureBuildToolLambdaIsActive({
      functionName,
      memoryMb: FILE_TEXT_EXTRACTOR_LAMBDA_MEMORY_MB,
      timeoutSeconds: FILE_TEXT_EXTRACTION_TIMEOUT_SECONDS,
      copyFiles: async (directory) => {
        await fs.writeFile(join(directory, 'index.js'), handlerCode);
      },
      withCommonLayer: false,
      isTenantIsolated: true,
      vpcConfig: this.systemFunctionVpcConfig,
    });

    return functionName;
  }

  async runYarnInstallCreateLayer({
    tenantId,
    workspaceId,
    ...params
  }: Omit<YarnInstallLambdaPayload, 'action' | 'egressProxyUrl'> & {
    tenantId: string;
    workspaceId: string;
  }): Promise<YarnInstallLambdaResult> {
    await this.ensureYarnInstallLambdaExists();

    const lambdaClient = await this.awsClient.getLambdaClient();

    const yarnInstallFunctionName = await this.getYarnInstallFunctionName();

    const payload: YarnInstallLambdaPayload = {
      action: 'createLayer',
      ...params,
      ...(isDefined(
        this.options.lambdaNetworkService.getEgressProxyConfig(),
      ) && {
        egressProxyUrl:
          await this.options.lambdaNetworkService.getEgressProxyUrl({
            workspaceId,
            logicFunctionId: YARN_INSTALL_FUNCTION_NAME_PREFIX,
            allowedOutboundHosts: [
              ...PACKAGE_REGISTRY_HOSTS,
              getBucketSpecificUploadHostOrThrow({
                uploadUrl: params.presignedUploadUrl,
                bucket: this.options.layerBucket,
              }),
            ],
            timeoutMs: YARN_INSTALL_LAMBDA_TIMEOUT_SECONDS * 1_000,
          }),
      }),
    };

    const result = await lambdaClient
      .send(
        new InvokeCommand({
          FunctionName: yarnInstallFunctionName,
          Payload: JSON.stringify(payload),
          LogType: LogType.Tail,
          TenantId: tenantId,
        }),
        {
          abortSignal: AbortSignal.timeout(
            YARN_INSTALL_LAMBDA_TIMEOUT_SECONDS * 1000,
          ),
        },
      )
      .catch(async (error) => {
        await this.awsClient.clearFunctionCache(yarnInstallFunctionName);

        throw error;
      });

    if (result.FunctionError) {
      const parsedResult = result.Payload
        ? JSON.parse(result.Payload.transformToString())
        : {};

      throw buildYarnInstallFailureException(parsedResult);
    }

    const parsedResult: YarnInstallLambdaResult = result.Payload
      ? JSON.parse(result.Payload.transformToString())
      : {};

    if (!parsedResult.success) {
      throw new Error('Yarn install Lambda did not report success');
    }

    return parsedResult;
  }

  private async ensureCommonLayerExists(): Promise<string> {
    const commonLayerName = await this.getCommonLayerName();
    const existingArn =
      await this.awsClient.getExistingLayerArn(commonLayerName);

    if (isDefined(existingArn)) {
      return existingArn;
    }

    const temporaryDirManager = new TemporaryDirManager();
    const { sourceTemporaryDir, lambdaZipPath } =
      await temporaryDirManager.init();

    try {
      await copyCommonLayerDependencies(sourceTemporaryDir);

      await createZipFile(sourceTemporaryDir, lambdaZipPath);

      const lambdaClient = await this.awsClient.getLambdaClient();

      const result = await lambdaClient.send(
        new PublishLayerVersionCommand({
          LayerName: commonLayerName,
          Content: { ZipFile: await fs.readFile(lambdaZipPath) },
          CompatibleRuntimes: [LOGIC_FUNCTION_RUNTIME],
        }),
      );

      if (!result.LayerVersionArn) {
        throw new Error(
          'PublishLayerVersion did not return a LayerVersionArn for common layer',
        );
      }

      return result.LayerVersionArn;
    } finally {
      await temporaryDirManager.clean();
    }
  }

  async ensureBuildToolLambdaIsActive({
    functionName,
    memoryMb,
    timeoutSeconds,
    copyFiles,
    withCommonLayer = true,
    isTenantIsolated = false,
    vpcConfig,
  }: {
    functionName: string;
    memoryMb: number;
    timeoutSeconds: number;
    copyFiles: (directory: string) => Promise<void>;
    withCommonLayer?: boolean;
    isTenantIsolated?: boolean;
    vpcConfig?: LambdaVpcConfig;
  }): Promise<void> {
    const existingFunction = await this.awsClient.getFunction(functionName);

    if (existingFunction?.Configuration?.State === 'Active') {
      return;
    }

    await this.cacheLockService.withLock(
      async () => {
        const existingFunction = await this.awsClient.getFunction(functionName);

        if (isDefined(existingFunction)) {
          if (existingFunction.Configuration?.State === 'Inactive') {
            const lambdaClient = await this.awsClient.getLambdaClient();

            await lambdaClient.send(
              new UpdateFunctionConfigurationCommand({
                FunctionName: functionName,
                MemorySize: memoryMb,
                Timeout: timeoutSeconds,
              }),
            );
          }

          await this.awsClient.waitFunctionActive(functionName);

          return;
        }

        const layers = withCommonLayer
          ? [await this.ensureCommonLayerExists()]
          : [];
        const temporaryDirManager = new TemporaryDirManager();
        const { sourceTemporaryDir, lambdaZipPath } =
          await temporaryDirManager.init();

        try {
          await copyFiles(sourceTemporaryDir);
          await createZipFile(sourceTemporaryDir, lambdaZipPath);

          const lambdaClient = await this.awsClient.getLambdaClient();
          const params: CreateFunctionCommandInput = {
            Code: { ZipFile: await fs.readFile(lambdaZipPath) },
            FunctionName: functionName,
            Layers: layers,
            Handler: 'index.handler',
            Role: this.options.lambdaRole,
            Tags: this.options.resourceTags,
            Runtime: LOGIC_FUNCTION_RUNTIME,
            Timeout: timeoutSeconds,
            MemorySize: memoryMb,
            EphemeralStorage: { Size: LAMBDA_EPHEMERAL_STORAGE_MB },
            ...(isTenantIsolated && {
              TenancyConfig: {
                TenantIsolationMode: TenantIsolationMode.PER_TENANT,
              },
            }),
            ...(isDefined(vpcConfig) && {
              VpcConfig: {
                SubnetIds: vpcConfig.subnetIds,
                SecurityGroupIds: vpcConfig.securityGroupIds,
              },
            }),
          };

          await lambdaClient.send(new CreateFunctionCommand(params));
        } finally {
          await temporaryDirManager.clean();
        }

        await this.awsClient.waitFunctionActive(functionName);
      },
      `lambda-tool-build:${functionName}`,
      {
        ttl: BUILD_LOCK_TTL_MS,
        ms: BUILD_LOCK_RETRY_MS,
        maxRetries: BUILD_LOCK_MAX_RETRIES,
      },
    );
  }

  private async ensureYarnInstallLambdaExists(): Promise<void> {
    await this.ensureBuildToolLambdaIsActive({
      functionName: await this.getYarnInstallFunctionName(),
      memoryMb: YARN_INSTALL_LAMBDA_MEMORY_MB,
      timeoutSeconds: YARN_INSTALL_LAMBDA_TIMEOUT_SECONDS,
      copyFiles: copyYarnInstall,
      isTenantIsolated: true,
      vpcConfig: this.systemFunctionVpcConfig,
    });
  }

  private async ensureBuilderLambdaExists(): Promise<void> {
    await this.ensureBuildToolLambdaIsActive({
      functionName: await this.getBuilderFunctionName(),
      memoryMb: BUILDER_LAMBDA_MEMORY_MB,
      timeoutSeconds: BUILDER_LAMBDA_TIMEOUT_SECONDS,
      copyFiles: copyBuilder,
      vpcConfig: this.systemFunctionVpcConfig,
    });
  }

  private async getCommonLayerName(): Promise<string> {
    if (isDefined(this.commonLayerName)) {
      return this.commonLayerName;
    }

    const [packageJson, yarnLock] = await Promise.all([
      fs.readFile(
        join(COMMON_LAYER_DEPENDENCIES_DIRNAME, 'package.json'),
        'utf-8',
      ),
      fs.readFile(
        join(COMMON_LAYER_DEPENDENCIES_DIRNAME, 'yarn.lock'),
        'utf-8',
      ),
    ]);

    this.commonLayerName = computeHashedLambdaResourceName({
      resourceNamePrefix: COMMON_LAYER_NAME_PREFIX,
      namespace: this.options.resourceNamespace,
      contents: [packageJson, yarnLock],
    });

    return this.commonLayerName;
  }

  private async getYarnInstallFunctionName(): Promise<string> {
    if (isDefined(this.yarnInstallFunctionName)) {
      return this.yarnInstallFunctionName;
    }

    const [handlerContent, installerContent] = await Promise.all([
      fs.readFile(YARN_INSTALL_HANDLER_PATH, 'utf-8'),
      fs.readFile(
        join(YARN_ENGINE_DIRNAME, 'install-yarn-dependencies.cjs'),
        'utf-8',
      ),
    ]);

    this.yarnInstallFunctionName = computeHashedLambdaResourceName({
      resourceNamePrefix: YARN_INSTALL_FUNCTION_NAME_PREFIX,
      namespace: this.options.resourceNamespace,
      contents: [
        handlerContent,
        installerContent,
        LOGIC_FUNCTION_RUNTIME,
        String(YARN_INSTALL_LAMBDA_MEMORY_MB),
        String(YARN_INSTALL_LAMBDA_TIMEOUT_SECONDS),
        String(LAMBDA_EPHEMERAL_STORAGE_MB),
        TenantIsolationMode.PER_TENANT,
        ...getLambdaVpcNameContents(this.systemFunctionVpcConfig),
      ],
    });

    return this.yarnInstallFunctionName;
  }

  private async getHttpEgressFunction(): Promise<{
    functionName: string;
    handlerCode: string;
  }> {
    if (isDefined(this.httpEgressFunction)) {
      return this.httpEgressFunction;
    }

    const handlerCode = await buildHttpEgressHandlerBundle();

    this.httpEgressFunction = {
      handlerCode,
      functionName: computeHashedLambdaResourceName({
        resourceNamePrefix: HTTP_EGRESS_FUNCTION_NAME_PREFIX,
        namespace: this.options.resourceNamespace,
        contents: [
          handlerCode,
          LOGIC_FUNCTION_RUNTIME,
          String(HTTP_EGRESS_LAMBDA_MEMORY_MB),
          String(HTTP_EGRESS_LAMBDA_TIMEOUT_SECONDS),
        ],
      }),
    };

    return this.httpEgressFunction;
  }

  private getSdkClientGeneratorFunction(): Promise<{
    functionName: string;
    handlerCode: string;
  }> {
    if (!isDefined(this.sdkClientGeneratorFunctionPromise)) {
      this.sdkClientGeneratorFunctionPromise =
        this.computeSdkClientGeneratorFunction().catch((error) => {
          this.sdkClientGeneratorFunctionPromise = undefined;

          throw error;
        });
    }

    return this.sdkClientGeneratorFunctionPromise;
  }

  private async computeSdkClientGeneratorFunction(): Promise<{
    functionName: string;
    handlerCode: string;
  }> {
    const [handlerCode, packageTemplateFingerprint, commonLayerName] =
      await Promise.all([
        buildSdkClientGenerationHandlerBundle(),
        computeSdkClientPackageTemplateFingerprint(),
        this.getCommonLayerName(),
      ]);

    return {
      handlerCode,
      // An existing function is never updated: whatever it runs on must
      // be in its name, including esbuild from the common layer.
      functionName: computeHashedLambdaResourceName({
        resourceNamePrefix: SDK_CLIENT_GENERATOR_FUNCTION_NAME_PREFIX,
        namespace: this.options.resourceNamespace,
        contents: [
          handlerCode,
          packageTemplateFingerprint,
          commonLayerName,
          LOGIC_FUNCTION_RUNTIME,
          String(SDK_CLIENT_GENERATOR_LAMBDA_MEMORY_MB),
          String(SDK_CLIENT_GENERATOR_LAMBDA_TIMEOUT_SECONDS),
          String(LAMBDA_EPHEMERAL_STORAGE_MB),
          ...getLambdaVpcNameContents(this.systemFunctionVpcConfig),
        ],
      }),
    };
  }

  private getFileTextExtractorFunction(): Promise<{
    functionName: string;
    handlerCode: string;
  }> {
    if (!isDefined(this.fileTextExtractorFunctionPromise)) {
      this.fileTextExtractorFunctionPromise =
        this.computeFileTextExtractorFunction().catch((error) => {
          this.fileTextExtractorFunctionPromise = undefined;

          throw error;
        });
    }

    return this.fileTextExtractorFunctionPromise;
  }

  private async computeFileTextExtractorFunction(): Promise<{
    functionName: string;
    handlerCode: string;
  }> {
    const handlerCode = await buildFileTextExtractionHandlerBundleOrThrow();

    return {
      handlerCode,
      functionName: computeHashedLambdaResourceName({
        resourceNamePrefix: FILE_TEXT_EXTRACTOR_FUNCTION_NAME_PREFIX,
        namespace: this.options.resourceNamespace,
        contents: [
          handlerCode,
          LOGIC_FUNCTION_RUNTIME,
          String(FILE_TEXT_EXTRACTOR_LAMBDA_MEMORY_MB),
          String(FILE_TEXT_EXTRACTION_TIMEOUT_SECONDS),
          String(LAMBDA_EPHEMERAL_STORAGE_MB),
          TenantIsolationMode.PER_TENANT,
          ...getLambdaVpcNameContents(this.systemFunctionVpcConfig),
        ],
      }),
    };
  }

  private async getBuilderFunctionName(): Promise<string> {
    if (isDefined(this.builderFunctionName)) {
      return this.builderFunctionName;
    }

    const handlerContent = await fs.readFile(BUILDER_HANDLER_PATH, 'utf-8');

    this.builderFunctionName = computeHashedLambdaResourceName({
      resourceNamePrefix: BUILDER_FUNCTION_NAME_PREFIX,
      namespace: this.options.resourceNamespace,
      contents: [
        handlerContent,
        LOGIC_FUNCTION_RUNTIME,
        String(BUILDER_LAMBDA_MEMORY_MB),
        String(BUILDER_LAMBDA_TIMEOUT_SECONDS),
        String(LAMBDA_EPHEMERAL_STORAGE_MB),
        ...getLambdaVpcNameContents(this.systemFunctionVpcConfig),
      ],
    });

    return this.builderFunctionName;
  }
}
