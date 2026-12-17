import { existsSync } from 'fs';
import { join } from 'path';

import { build } from 'esbuild';
import { isDefined } from 'twenty-shared/utils';

import { FILE_TEXT_EXTRACTION_HANDLER_UNUSED_OPTIONAL_PACKAGES } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-handler-unused-optional-packages.constant';

export const buildFileTextExtractionHandlerBundleOrThrow =
  async (): Promise<string> => {
    const handlerDirectory = join(__dirname, '..');
    const entryPathWithoutExtension = join(
      handlerDirectory,
      'file-text-extraction.handler',
    );
    const compiledEntryPath = `${entryPathWithoutExtension}.js`;

    const result = await build({
      entryPoints: [
        existsSync(compiledEntryPath)
          ? compiledEntryPath
          : `${entryPathWithoutExtension}.ts`,
      ],
      bundle: true,
      platform: 'node',
      target: 'node22',
      format: 'cjs',
      external: FILE_TEXT_EXTRACTION_HANDLER_UNUSED_OPTIONAL_PACKAGES,
      // The bundle is hashed into the Lambda function name, so the working directory must not show in it
      absWorkingDir: handlerDirectory,
      write: false,
      metafile: true,
      logLevel: 'silent',
    });

    // twenty-shared only exposes barrels, which pull in React, class-validator and zod
    const forbiddenInput = Object.keys(result.metafile.inputs).find((input) =>
      /(?:^|\/)(?:@nestjs|typeorm|twenty-shared)\//.test(input),
    );

    if (isDefined(forbiddenInput)) {
      throw new Error(
        `The file text extraction handler bundle must stay framework-free but includes ${forbiddenInput}`,
      );
    }

    return result.outputFiles[0].text;
  };
