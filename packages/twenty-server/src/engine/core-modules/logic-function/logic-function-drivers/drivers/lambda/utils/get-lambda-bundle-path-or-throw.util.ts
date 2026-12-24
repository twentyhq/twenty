import { BUNDLES_DIRECTORY_NAME } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { isLambdaBundleChecksum } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-lambda-bundle-checksum.util';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

export const getLambdaBundlePathOrThrow = (checksum: string | null): string => {
  if (!isLambdaBundleChecksum(checksum)) {
    throw new LogicFunctionException(
      `Invalid logic function bundle checksum: ${JSON.stringify(checksum)}`,
      LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
    );
  }

  return `${BUNDLES_DIRECTORY_NAME}/${checksum}.mjs`;
};
