import { type LogicFunctionExecuteError } from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';

const MISSING_BUNDLE_ERROR_TYPE = 'LogicFunctionBundleNotInstalledError';

// The executor raises this before it loads any bundle, so the run can safely start again.
export const isMissingLambdaBundleError = ({
  error,
  bundlePath,
}: {
  error: Partial<LogicFunctionExecuteError> | null;
  bundlePath: string;
}): boolean =>
  error?.errorType === MISSING_BUNDLE_ERROR_TYPE &&
  error.errorMessage ===
    `Logic function bundle is not installed: ${bundlePath}`;
