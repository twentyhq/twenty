import { join } from 'path';

import { FILE_TEXT_EXTRACTION_HANDLER_UNUSED_OPTIONAL_PACKAGES } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-handler-unused-optional-packages.constant';
import { type IsolatedFunction } from 'src/engine/core-modules/isolated-function/types/isolated-function.type';

export const FILE_TEXT_EXTRACTION_ISOLATED_FUNCTION: IsolatedFunction = {
  name: 'twenty-file-text-extractor',
  handlerPathWithoutExtension: join(
    __dirname,
    '..',
    'file-text-extraction.handler',
  ),
  externalPackages: FILE_TEXT_EXTRACTION_HANDLER_UNUSED_OPTIONAL_PACKAGES,
  memoryMb: 2048,
  timeoutSeconds: 60,
};
