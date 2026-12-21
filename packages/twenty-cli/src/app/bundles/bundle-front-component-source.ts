import * as esbuild from 'esbuild';
import { realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { APPLICATION_SOURCE_FILE_EXTENSIONS } from 'twenty-shared/application';
import { getCommonFrontComponentBuildOptions } from 'twenty-shared/front-component-build';

import { SCRIPT_EXTENSION } from '@/app/bundles/constants/script-extension';
import { createExternalizeUnresolvedImportsPlugin } from '@/app/bundles/plugins/externalize-unresolved-imports.plugin';
import { createLoadFromSourceCopyPlugin } from '@/app/bundles/plugins/load-from-source-copy.plugin';

const ASSET_LOADERS = Object.fromEntries(
  APPLICATION_SOURCE_FILE_EXTENSIONS.filter(
    (extension) => !SCRIPT_EXTENSION.test(extension) && extension !== '.json',
  ).map((extension) => [extension, 'empty' as const]),
);

export const bundleFrontComponentSource = async ({
  appPath,
  sourceCopyDirectory,
  sourceComponentPath,
}: {
  appPath: string;
  sourceCopyDirectory: string;
  sourceComponentPath: string;
}): Promise<string> => {
  const appDirectory = await realpath(appPath);

  const { outputFiles } = await esbuild.build({
    ...getCommonFrontComponentBuildOptions(),
    absWorkingDir: appDirectory,
    entryPoints: [join(appDirectory, sourceComponentPath)],
    tsconfig: join(appDirectory, 'tsconfig.json'),
    packages: 'external',
    minify: false,
    write: false,
    loader: ASSET_LOADERS,
    plugins: [
      createExternalizeUnresolvedImportsPlugin(),
      createLoadFromSourceCopyPlugin({ appDirectory, sourceCopyDirectory }),
    ],
  });

  return outputFiles.map(({ text }) => text).join('\n');
};
