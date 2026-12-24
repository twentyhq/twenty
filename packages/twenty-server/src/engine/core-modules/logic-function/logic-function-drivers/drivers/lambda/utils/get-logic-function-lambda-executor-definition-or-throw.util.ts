import { isNonEmptyString } from '@sniptt/guards';

import { PREBUILT_BUNDLE_FILE_NAME } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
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
  const functionName = getLambdaExecutorFunctionName(flatLogicFunction);

  if (executionMode !== LogicFunctionExecutionMode.PREBUILT) {
    return {
      functionName,
      workspaceId,
      bundles: [],
      bundleChecksum: undefined,
    };
  }

  if (!isNonEmptyString(checksum)) {
    throw new LogicFunctionException(
      `Cannot install prebuilt bundle for function '${id}' without a checksum`,
      LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
    );
  }

  return {
    functionName,
    workspaceId,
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
