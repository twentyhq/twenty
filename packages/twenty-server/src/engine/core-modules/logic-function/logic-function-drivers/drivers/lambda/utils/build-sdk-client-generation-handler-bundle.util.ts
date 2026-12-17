import { join } from 'path';

import { buildFrameworkFreeHandlerBundleOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-framework-free-handler-bundle-or-throw.util';
import {
  SdkClientException,
  SdkClientExceptionCode,
} from 'src/engine/core-modules/sdk-client/exceptions/sdk-client.exception';

// esbuild comes from the common layer: it ships a native binary. archiver is
// bundled because the Lambda Node runtime disables require() of ES modules.
const COMMON_LAYER_PACKAGES = ['esbuild'];

export const buildSdkClientGenerationHandlerBundle = (): Promise<string> =>
  buildFrameworkFreeHandlerBundleOrThrow({
    entryPathWithoutExtension: join(
      __dirname,
      '..',
      'sdk-client-generation',
      'sdk-client-generation-lambda.handler',
    ),
    externalPackages: COMMON_LAYER_PACKAGES,
    createForbiddenInputError: (forbiddenInput) =>
      new SdkClientException(
        `The SDK client generation Lambda bundle must stay framework-free but includes ${forbiddenInput}`,
        SdkClientExceptionCode.GENERATION_FAILED,
      ),
  });
