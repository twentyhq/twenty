import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';

import { isArray, isBoolean, isString } from '@sniptt/guards';
import * as esbuild from 'esbuild';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type SourceValidationResult } from '@/app/source/types/source-validation-result.type';
import { getManifestModuleBuildOptions } from '@/app/source/get-manifest-module-build-options';
import { CliError } from '@/output/cli-error';

type CompiledModuleWrapper = (
  exports: Record<string, unknown>,
  require: NodeRequire,
  module: { exports: Record<string, unknown> },
  filename: string,
  dirname: string,
) => void;

type CachedCompiledModule = {
  outputHash: string;
  wrapper: CompiledModuleWrapper;
};

const compiledModuleCacheByFilePath = new Map<string, CachedCompiledModule>();

const getCompiledWrapper = (
  code: string,
  filePath: string,
): CompiledModuleWrapper => {
  const outputHash = createHash('sha1').update(code).digest('hex');

  const cachedModule = compiledModuleCacheByFilePath.get(filePath);

  if (isDefined(cachedModule) && cachedModule.outputHash === outputHash) {
    return cachedModule.wrapper;
  }

  const compiledWrapper = vm.compileFunction(
    code,
    ['exports', 'require', 'module', '__filename', '__dirname'],
    { filename: filePath },
  ) as unknown as CompiledModuleWrapper;

  compiledModuleCacheByFilePath.set(filePath, {
    outputHash,
    wrapper: compiledWrapper,
  });

  return compiledWrapper;
};

export const extractManifestFromFile = async <
  TConfig = Record<string, unknown>,
>({
  filePath,
  appPath,
  bundledCodeByFilePath,
}: {
  filePath: string;
  appPath: string;
  bundledCodeByFilePath?: Map<string, string>;
}): Promise<SourceValidationResult<TConfig>> => {
  const module = await loadModule({ filePath, appPath, bundledCodeByFilePath });

  return extractDefaultConfigFromModuleOrThrow(
    module,
    filePath,
  ) as SourceValidationResult<TConfig>;
};

const loadModule = async ({
  filePath,
  appPath,
  bundledCodeByFilePath,
}: {
  filePath: string;
  appPath: string;
  bundledCodeByFilePath?: Map<string, string>;
}): Promise<Record<string, unknown>> => {
  const appRequire = createRequire(path.join(appPath, 'package.json'));

  const code =
    bundledCodeByFilePath?.get(filePath) ??
    (
      await esbuild.build({
        ...(await getManifestModuleBuildOptions(appPath)),
        entryPoints: [filePath],
        write: false,
      })
    ).outputFiles[0].text;

  const compiledWrapper = getCompiledWrapper(code, filePath);

  const moduleShim: { exports: Record<string, unknown> } = { exports: {} };

  compiledWrapper(
    moduleShim.exports,
    appRequire,
    moduleShim,
    filePath,
    path.dirname(filePath),
  );

  return moduleShim.exports;
};

const extractDefaultConfigFromModuleOrThrow = (
  module: Record<string, unknown>,
  filePath: string,
): SourceValidationResult => {
  const result = module.default;

  if (
    isPlainObject(result) &&
    isBoolean(result.success) &&
    isPlainObject(result.config) &&
    isArray(result.errors) &&
    result.errors.every(isString) &&
    (!isDefined(result.warnings) ||
      (isArray(result.warnings) && result.warnings.every(isString)))
  ) {
    return {
      success: result.success,
      config: result.config,
      errors: result.errors,
      ...(isDefined(result.warnings) ? { warnings: result.warnings } : {}),
    };
  }

  throw new CliError({
    code: 'SDK_SOURCE_UNSUPPORTED',
    message: `The definition in ${filePath} must export a twenty-sdk ValidationResult with success, config and errors.`,
    hint: 'Use the SDK define functions, rename local helpers with the same names, or install a compatible twenty-sdk version.',
  });
};
