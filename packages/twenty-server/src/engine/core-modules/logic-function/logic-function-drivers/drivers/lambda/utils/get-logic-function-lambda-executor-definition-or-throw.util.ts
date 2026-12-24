import { isNonEmptyString } from '@sniptt/guards';

import {
  LAMBDA_EXECUTOR_MINIMUM_VERSION,
  PREBUILT_BUNDLE_FILE_NAME,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type LambdaExecutorDefinition } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-definition.type';
import { getLambdaExecutorFunctionName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-executor-function-name.util';
import { type ExecutableFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/executable-flat-logic-function.type';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

export const getLogicFunctionLambdaExecutorDefinitionOrThrow = (
  flatLogicFunction: Pick<
    ExecutableFlatLogicFunction,
    | 'id'
    | 'workspaceId'
    | 'executorNamePrefix'
    | 'executionMode'
    | 'builtHandlerPath'
    | 'checksum'
  >,
): LambdaExecutorDefinition => {
  const { id, workspaceId, executionMode, builtHandlerPath, checksum } =
    flatLogicFunction;
  const executor = {
    functionName: getLambdaExecutorFunctionName(flatLogicFunction),
    workspaceId,
    minimumExecutorVersion: LAMBDA_EXECUTOR_MINIMUM_VERSION,
    shouldVerifyBundles: false,
  };

  if (executionMode !== LogicFunctionExecutionMode.PREBUILT) {
    return { ...executor, bundles: [], bundleChecksum: undefined };
  }

  if (!isNonEmptyString(checksum)) {
    throw new LogicFunctionException(
      `Cannot install prebuilt bundle for function '${id}' without a checksum`,
      LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
    );
  }

  return {
    ...executor,
    bundles: [
      {
        logicFunctionId: id,
        builtHandlerPath,
        checksum,
        filePath: PREBUILT_BUNDLE_FILE_NAME,
      },
    ],
    bundleChecksum: checksum,
  };
};
