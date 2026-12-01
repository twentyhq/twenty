import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

export const toPrebuiltBundleInstallException = ({
  error,
  flatLogicFunction,
}: {
  error: unknown;
  flatLogicFunction: Pick<FlatLogicFunction, 'id' | 'checksum'>;
}): LogicFunctionException =>
  error instanceof LogicFunctionException &&
  error.code === LogicFunctionExceptionCode.LOGIC_FUNCTION_RATE_LIMITED
    ? error
    : new LogicFunctionException(
        `Failed to install the prebuilt bundle for function '${flatLogicFunction.id}' (expected=${flatLogicFunction.checksum ?? 'none'})`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
      );
