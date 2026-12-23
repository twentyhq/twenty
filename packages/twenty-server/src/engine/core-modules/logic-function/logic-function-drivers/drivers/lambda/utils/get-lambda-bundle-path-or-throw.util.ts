import { BUNDLES_DIRECTORY_NAME } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

// The app author declares the checksum, md5 today, and it becomes a file path in the Lambda.
const BUNDLE_CHECKSUM_REGEX = /^(?:[a-f0-9]{32}|[a-f0-9]{64})$/;

export const getLambdaBundlePathOrThrow = (checksum: string): string => {
  if (!BUNDLE_CHECKSUM_REGEX.test(checksum)) {
    throw new LogicFunctionException(
      `Invalid logic function bundle checksum: ${JSON.stringify(checksum)}`,
      LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
    );
  }

  return `${BUNDLES_DIRECTORY_NAME}/${checksum}.mjs`;
};
