import * as fs from 'fs/promises';
import { dirname, join } from 'path';

import {
  type GetFunctionCommandOutput,
  UpdateFunctionCodeCommand,
} from '@aws-sdk/client-lambda';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  LAMBDA_EXECUTOR_VERSION,
  LAMBDA_EXECUTOR_VERSION_TAG,
  LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { type LambdaExecutorBundle } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-bundle.type';
import { type LambdaExecutorContext } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-context.type';
import { type LambdaExecutorDefinition } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-definition.type';
import { isLambdaBundleMatchingChecksum } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-lambda-bundle-matching-checksum.util';
import { copyExecutor } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/copy-executor';
import { createZipFile } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/create-zip-file';
import { TemporaryDirManager } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/temporary-dir-manager';
import { toPrebuiltBundleInstallException } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/to-prebuilt-bundle-install-exception';
import { type LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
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
    executorDefinition: { bundleChecksum, minimumExecutorVersion },
    lambdaExecutor,
  }: {
    executorDefinition: Pick<
      LambdaExecutorDefinition,
      'bundleChecksum' | 'minimumExecutorVersion'
    >;
    lambdaExecutor: Pick<GetFunctionCommandOutput, 'Tags'>;
  }): boolean {
    return (
      !this.isExecutorOutdated({ lambdaExecutor, minimumExecutorVersion }) &&
      (!isDefined(bundleChecksum) ||
        lambdaExecutor.Tags?.[LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG] ===
          bundleChecksum)
    );
  }

  getTags({
    bundleChecksum,
  }: Pick<LambdaExecutorDefinition, 'bundleChecksum'>): Record<string, string> {
    return {
      [LAMBDA_EXECUTOR_VERSION_TAG]: String(LAMBDA_EXECUTOR_VERSION),
      ...(isDefined(bundleChecksum) && {
        [LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG]: bundleChecksum,
      }),
    };
  }

  async buildZip({
    executorDefinition: { workspaceId, bundles, shouldVerifyBundles },
    flatApplication,
  }: LambdaExecutorContext): Promise<Uint8Array> {
    const temporaryDirManager = new TemporaryDirManager();
    const { sourceTemporaryDir, lambdaZipPath } =
      await temporaryDirManager.init();

    try {
      await copyExecutor(sourceTemporaryDir);

      for (const bundle of bundles) {
        const bundlePath = join(sourceTemporaryDir, bundle.filePath);
        const bundleCode = await this.getBundleCode({
          bundle,
          workspaceId,
          flatApplication,
        });

        // An install stores the new bundles before the metadata that names them.
        if (
          shouldVerifyBundles &&
          !isLambdaBundleMatchingChecksum({
            bundleCode,
            checksum: bundle.checksum,
          })
        ) {
          throw new LogicFunctionException(
            `Stored bundle of function '${bundle.logicFunctionId}' does not match its checksum ${bundle.checksum}`,
            LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
          );
        }

        await fs.mkdir(dirname(bundlePath), { recursive: true });
        await fs.writeFile(bundlePath, bundleCode, 'utf8');
      }

      await createZipFile(sourceTemporaryDir, lambdaZipPath);

      return await fs.readFile(lambdaZipPath);
    } finally {
      await temporaryDirManager.clean();
    }
  }

  private async getBundleCode({
    bundle: { logicFunctionId, builtHandlerPath, checksum },
    workspaceId,
    flatApplication,
  }: {
    bundle: Omit<LambdaExecutorBundle, 'filePath'>;
    workspaceId: string;
    flatApplication: Pick<FlatApplication, 'universalIdentifier'>;
  }): Promise<string> {
    try {
      return await this.logicFunctionResourceService.getBuiltCode({
        workspaceId,
        applicationUniversalIdentifier: flatApplication.universalIdentifier,
        builtHandlerPath,
      });
    } catch (error) {
      throw toPrebuiltBundleInstallException({
        error,
        flatLogicFunction: { id: logicFunctionId, checksum },
      });
    }
  }

  async upload({
    functionName,
    codeZip,
  }: {
    functionName: string;
    codeZip: Uint8Array;
  }): Promise<void> {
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
  private isExecutorOutdated({
    lambdaExecutor,
    minimumExecutorVersion,
  }: {
    lambdaExecutor: Pick<GetFunctionCommandOutput, 'Tags'>;
    minimumExecutorVersion: number;
  }): boolean {
    const deployedVersion = Number(
      lambdaExecutor.Tags?.[LAMBDA_EXECUTOR_VERSION_TAG],
    );

    return (
      !Number.isInteger(deployedVersion) ||
      deployedVersion < minimumExecutorVersion
    );
  }
}
