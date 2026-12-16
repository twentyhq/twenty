import { Logger } from '@nestjs/common';

import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

const logger = new Logger('PrebuiltBundleInstall');

export const toPrebuiltBundleInstallException = ({
  error,
  flatLogicFunction,
}: {
  error: unknown;
  flatLogicFunction: Pick<FlatLogicFunction, 'id' | 'checksum'>;
}): LogicFunctionException => {
  if (
    error instanceof LogicFunctionException &&
    error.code === LogicFunctionExceptionCode.LOGIC_FUNCTION_RATE_LIMITED
  ) {
    return error;
  }

  logger.error(
    `Failed to install the prebuilt bundle for function '${flatLogicFunction.id}': ${error instanceof Error ? error.message : String(error)}`,
    error instanceof Error ? error.stack : undefined,
  );

  return new LogicFunctionException(
    `Failed to install the prebuilt bundle for function '${flatLogicFunction.id}' (expected=${flatLogicFunction.checksum ?? 'none'})`,
    LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
  );
};
