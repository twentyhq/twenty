import type * as esbuild from 'esbuild';
import { readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';

import { pathExists } from '@/app/fs-utils';
import { isInsideDirectory } from '@/utils/is-inside-directory';

export const createLoadFromSourceCopyPlugin = ({
  appDirectory,
  sourceCopyDirectory,
}: {
  appDirectory: string;
  sourceCopyDirectory: string;
}): esbuild.Plugin => ({
  name: 'load-from-source-copy',
  setup(build) {
    build.onLoad({ filter: /.*/, namespace: 'file' }, async (args) => {
      if (
        !isInsideDirectory({ filePath: args.path, directory: appDirectory })
      ) {
        return undefined;
      }

      const sourceCopyPath = join(
        sourceCopyDirectory,
        relative(appDirectory, args.path),
      );

      if (!(await pathExists(sourceCopyPath))) {
        return undefined;
      }

      return {
        contents: await readFile(sourceCopyPath),
        loader: 'default',
        resolveDir: dirname(args.path),
      };
    });
  },
});
