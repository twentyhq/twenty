import crypto from 'crypto';
import * as fs from 'fs/promises';
import { join } from 'path';

import {
  type GetFunctionCommandOutput,
  UpdateFunctionCodeCommand,
} from '@aws-sdk/client-lambda';
import { isNonEmptyString } from '@sniptt/guards';

import {
  LAMBDA_EXECUTOR_VERSION,
  LAMBDA_EXECUTOR_VERSION_TAG,
  LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG,
  PREBUILT_BUNDLE_FILE_NAME,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { type LambdaExecutorContext } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-context.type';
import { getLambdaExecutorFunctionName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-executor-function-name.util';
import { type ExecutableFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/executable-flat-logic-function.type';
import { copyExecutor } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/copy-executor';
import { createZipFile } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/create-zip-file';
import { TemporaryDirManager } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/temporary-dir-manager';
import { toPrebuiltBundleInstallException } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/to-prebuilt-bundle-install-exception';
import { type LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

export class LambdaExecutorCodeService {
  constructor(
    private readonly awsClient: LambdaAwsClientService,
    private readonly logicFunctionResourceService: LogicFunctionResourceService,
  ) {}

  isInstalled({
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

  async buildZip({
    flatLogicFunction,
    flatApplication,
  }: LambdaExecutorContext): Promise<{
    codeZip: Uint8Array;
    tags: Record<string, string>;
  }> {
    const temporaryDirManager = new TemporaryDirManager();
    const { sourceTemporaryDir, lambdaZipPath } =
      await temporaryDirManager.init();

    try {
      await copyExecutor(sourceTemporaryDir);

      let installedBundleChecksum = '';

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

        // The stored file can be ahead of the function's checksum when a sync fails after its upload.
        installedBundleChecksum = crypto
          .createHash('md5')
          .update(bundle)
          .digest('hex');
      }

      await createZipFile(sourceTemporaryDir, lambdaZipPath);

      return {
        codeZip: await fs.readFile(lambdaZipPath),
        tags: {
          [LAMBDA_EXECUTOR_VERSION_TAG]: String(LAMBDA_EXECUTOR_VERSION),
          [LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG]: installedBundleChecksum,
        },
      };
    } finally {
      await temporaryDirManager.clean();
    }
  }

  async upload({
    flatLogicFunction,
    codeZip,
  }: {
    flatLogicFunction: ExecutableFlatLogicFunction;
    codeZip: Uint8Array;
  }): Promise<void> {
    const functionName = getLambdaExecutorFunctionName(flatLogicFunction);
    const lambdaClient = await this.awsClient.getLambdaClient();

    await lambdaClient.send(
      new UpdateFunctionCodeCommand({
        FunctionName: functionName,
        ZipFile: codeZip,
      }),
    );
    await this.awsClient.waitFunctionUpdated(functionName);
  }

  // A Lambda on a newer executor, left by a newer pod during a rollout, is used as is.
  isExecutorOutdated(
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
}
