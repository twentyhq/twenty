import { type OnFileBuiltCallback } from '@/app/bundles/types/on-file-built-callback.type';
import crypto from 'crypto';
import type * as esbuild from 'esbuild';
import { readFile } from 'node:fs/promises';
import path from 'path';
import { FileFolder } from 'twenty-shared/types';

const SDK_CLIENT_IMPORT_PREFIX = 'twenty-client-sdk';
const SDK_CLIENT_CORE_IMPORT = 'twenty-client-sdk/core';

export type ProcessEsbuildResultParams = {
  result: esbuild.BuildResult;
  appPath: string;
  fileFolder: FileFolder;
  lastChecksums: Map<string, string>;
  onFileBuilt?: OnFileBuiltCallback;
};

export const processEsbuildResult = async ({
  result,
  appPath,
  fileFolder,
  lastChecksums,
  onFileBuilt,
}: ProcessEsbuildResultParams) => {
  const outputFiles = Object.keys(result.metafile?.outputs ?? {}).filter(
    (file) => file.endsWith('.mjs'),
  );

  for (const outputFile of outputFiles) {
    const absoluteBuiltFile = path.resolve(outputFile);
    const relativeBuiltPath = path.relative(appPath, absoluteBuiltFile);
    const absoluteSourcePath =
      result.metafile?.outputs?.[outputFile]?.entryPoint || '';
    const relativeSourcePath = path.relative(appPath, absoluteSourcePath);

    const content = await readFile(absoluteBuiltFile);

    const checksumAlgorithm =
      fileFolder === FileFolder.BuiltFrontComponent ? 'sha256' : 'md5';
    const checksum = crypto
      .createHash(checksumAlgorithm)
      .update(content)
      .digest('hex');

    const lastChecksum = lastChecksums.get(relativeBuiltPath);

    if (lastChecksum === checksum) {
      continue;
    }

    lastChecksums.set(relativeBuiltPath, checksum);

    const outputMeta = result.metafile?.outputs?.[outputFile];
    const externalImportPaths = (outputMeta?.imports ?? [])
      .filter((imported) => imported.external === true)
      .map((imported) => imported.path);
    const usesSdkClient = externalImportPaths.some((importPath) =>
      importPath.startsWith(SDK_CLIENT_IMPORT_PREFIX),
    );
    const usesSdkClientCore = externalImportPaths.includes(
      SDK_CLIENT_CORE_IMPORT,
    );

    if (onFileBuilt) {
      await onFileBuilt({
        fileFolder,
        builtPath: relativeBuiltPath,
        sourcePath: relativeSourcePath,
        checksum,
        usesSdkClient,
        usesSdkClientCore,
      });
    }
  }
};
