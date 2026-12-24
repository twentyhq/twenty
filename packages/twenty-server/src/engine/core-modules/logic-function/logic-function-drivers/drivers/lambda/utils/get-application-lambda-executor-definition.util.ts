import { createHash } from 'crypto';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { LAMBDA_EXECUTOR_BUNDLE_PATH_MINIMUM_VERSION } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type LambdaExecutorBundle } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-bundle.type';
import { type LambdaExecutorDefinition } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-definition.type';
import { getApplicationLambdaExecutorName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-application-lambda-executor-name.util';
import { getLambdaBundlePathOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-bundle-path-or-throw.util';
import { isLambdaBundleChecksum } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-lambda-bundle-checksum.util';
import { isLogicFunctionInApplicationLambdaExecutor } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-logic-function-in-application-lambda-executor.util';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

export const getApplicationLambdaExecutorDefinition = ({
  workspaceId,
  flatApplication,
  flatLogicFunctions,
}: {
  workspaceId: string;
  flatApplication: Pick<
    FlatApplication,
    'id' | 'universalIdentifier' | 'sourceType'
  >;
  flatLogicFunctions: Pick<
    FlatLogicFunction,
    | 'id'
    | 'applicationId'
    | 'deletedAt'
    | 'executionMode'
    | 'isBuildUpToDate'
    | 'builtHandlerPath'
    | 'checksum'
  >[];
}): LambdaExecutorDefinition | undefined => {
  const bundleByChecksum = new Map<string, LambdaExecutorBundle>();

  for (const flatLogicFunction of flatLogicFunctions) {
    const { id, builtHandlerPath, checksum } = flatLogicFunction;

    if (
      isLambdaBundleChecksum(checksum) &&
      isLogicFunctionInApplicationLambdaExecutor({
        flatLogicFunction,
        flatApplication,
      })
    ) {
      bundleByChecksum.set(checksum, {
        logicFunctionId: id,
        builtHandlerPath,
        checksum,
        filePath: getLambdaBundlePathOrThrow(checksum),
      });
    }
  }

  if (bundleByChecksum.size === 0) {
    return undefined;
  }

  const sortedChecksums = [...bundleByChecksum.keys()].sort();

  return {
    functionName: getApplicationLambdaExecutorName({
      workspaceId,
      applicationUniversalIdentifier: flatApplication.universalIdentifier,
    }),
    workspaceId,
    bundles: [...bundleByChecksum.values()],
    bundleChecksum: createHash('sha256')
      .update(sortedChecksums.join('\n'))
      .digest('hex'),
    minimumExecutorVersion: LAMBDA_EXECUTOR_BUNDLE_PATH_MINIMUM_VERSION,
    shouldVerifyBundles: true,
  };
};
