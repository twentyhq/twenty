import { join } from 'path';

import { FILE_TEXT_EXTRACTION_HANDLER_UNUSED_OPTIONAL_PACKAGES } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-handler-unused-optional-packages.constant';
import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/file-text-extraction/exceptions/file-text-extraction.exception';
import { buildFrameworkFreeHandlerBundleOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-framework-free-handler-bundle-or-throw.util';

export const buildFileTextExtractionHandlerBundleOrThrow =
  (): Promise<string> =>
    buildFrameworkFreeHandlerBundleOrThrow({
      entryPathWithoutExtension: join(
        __dirname,
        '..',
        'file-text-extraction.handler',
      ),
      externalPackages: FILE_TEXT_EXTRACTION_HANDLER_UNUSED_OPTIONAL_PACKAGES,
      createForbiddenInputError: (forbiddenInput) =>
        new FileTextExtractionException(
          `The file text extraction handler bundle must stay framework-free but includes ${forbiddenInput}`,
          FileTextExtractionExceptionCode.EXTRACTION_FAILED,
        ),
    });
