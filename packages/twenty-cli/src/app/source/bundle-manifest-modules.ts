import path from 'node:path';

import * as esbuild from 'esbuild';
import { isDefined } from 'twenty-shared/utils';

import { getManifestModuleBuildOptions } from '@/app/source/get-manifest-module-build-options';

// One esbuild call for every entity file instead of one per file: each entry
// still gets its own self-contained bundle. On any build error the map is
// empty, so each file is built alone and reports its own error as before.
export const bundleManifestModules = async ({
  appPath,
  filePaths,
}: {
  appPath: string;
  filePaths: string[];
}): Promise<Map<string, string>> => {
  const bundledCodeByFilePath = new Map<string, string>();

  if (filePaths.length === 0) {
    return bundledCodeByFilePath;
  }

  let result: esbuild.BuildResult<{ metafile: true; write: false }>;

  try {
    result = await esbuild.build({
      ...(await getManifestModuleBuildOptions(appPath)),
      entryPoints: filePaths,
      absWorkingDir: appPath,
      outdir: path.join(appPath, '.twenty', 'manifest-modules'),
      metafile: true,
      write: false,
    });
  } catch {
    return bundledCodeByFilePath;
  }

  const outputTextByPath = new Map(
    result.outputFiles.map((outputFile) => [outputFile.path, outputFile.text]),
  );

  for (const [outputPath, output] of Object.entries(result.metafile.outputs)) {
    const code = outputTextByPath.get(path.resolve(appPath, outputPath));

    if (isDefined(output.entryPoint) && isDefined(code)) {
      bundledCodeByFilePath.set(path.resolve(appPath, output.entryPoint), code);
    }
  }

  return bundledCodeByFilePath;
};
