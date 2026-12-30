import { existsSync } from 'fs';
import { dirname } from 'path';

import { build } from 'esbuild';
import { isDefined } from 'twenty-shared/utils';

const FORBIDDEN_BUNDLE_INPUT_REGEX =
  /(?:^|\/)(?:@nestjs|typeorm|twenty-shared)\//;

export const buildFrameworkFreeHandlerBundleOrThrow = async ({
  entryPathWithoutExtension,
  externalPackages,
  createForbiddenInputError,
}: {
  entryPathWithoutExtension: string;
  externalPackages: string[];
  createForbiddenInputError: (forbiddenInput: string) => Error;
}): Promise<string> => {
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
    external: externalPackages,
    absWorkingDir: dirname(entryPathWithoutExtension),
    write: false,
    metafile: true,
    logLevel: 'silent',
  });

  const forbiddenInput = Object.keys(result.metafile.inputs).find((input) =>
    FORBIDDEN_BUNDLE_INPUT_REGEX.test(input),
  );

  if (isDefined(forbiddenInput)) {
    throw createForbiddenInputError(forbiddenInput);
  }

  return result.outputFiles[0].text;
};
