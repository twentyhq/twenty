import * as esbuild from 'esbuild';
import { join } from 'node:path';
import { APPLICATION_SOURCE_FILE_EXTENSIONS } from 'twenty-shared/application';
import { getCommonFrontComponentBuildOptions } from 'twenty-shared/front-component-build';

import { SCRIPT_EXTENSION } from '@/app/bundles/constants/script-extension';
import { createExternalizeUnresolvedImportsPlugin } from '@/app/bundles/plugins/externalize-unresolved-imports.plugin';

const ASSET_LOADERS = Object.fromEntries(
  APPLICATION_SOURCE_FILE_EXTENSIONS.filter(
    (extension) => !SCRIPT_EXTENSION.test(extension) && extension !== '.json',
  ).map((extension) => [extension, 'empty' as const]),
);

export const bundleFrontComponentSource = async ({
  sourceDirectory,
  sourceComponentPath,
}: {
  sourceDirectory: string;
  sourceComponentPath: string;
}): Promise<string> => {
  const { outputFiles } = await esbuild.build({
    ...getCommonFrontComponentBuildOptions(),
    absWorkingDir: sourceDirectory,
    entryPoints: [join(sourceDirectory, sourceComponentPath)],
    tsconfig: join(sourceDirectory, 'tsconfig.json'),
    packages: 'external',
    minify: false,
    write: false,
    loader: ASSET_LOADERS,
    plugins: [createExternalizeUnresolvedImportsPlugin()],
  });

  return outputFiles.map(({ text }) => text).join('\n');
};
