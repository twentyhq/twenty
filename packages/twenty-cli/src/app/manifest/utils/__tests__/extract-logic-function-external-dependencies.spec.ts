import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'path';

import { afterEach, describe, expect, it } from 'vitest';

import { extractLogicFunctionExternalDependencies } from '@/app/manifest/utils/extract-logic-function-external-dependencies';

const scratchDirectories: string[] = [];

const writeAppPackageJson = async (packageJson: unknown): Promise<string> => {
  const appPath = await mkdtemp(join(tmpdir(), 'external-dependencies-'));

  scratchDirectories.push(appPath);
  await writeFile(
    join(appPath, 'package.json'),
    JSON.stringify(packageJson),
    'utf-8',
  );

  return appPath;
};

describe('extractLogicFunctionExternalDependencies', () => {
  afterEach(async () => {
    await Promise.all(
      scratchDirectories
        .splice(0)
        .map((directory) => rm(directory, { recursive: true, force: true })),
    );
  });

  it('extracts the declared packages', async () => {
    const appPath = await writeAppPackageJson({
      logicFunctionExternalDependencies: ['sharp'],
      dependencies: { sharp: '^0.35.5', zod: '^4.0.0' },
    });

    expect(await extractLogicFunctionExternalDependencies(appPath)).toEqual({
      externalDependencies: ['sharp'],
      errors: [],
      warnings: [],
    });
  });

  it('keeps an empty list so that nothing is installed', async () => {
    const appPath = await writeAppPackageJson({
      logicFunctionExternalDependencies: [],
      dependencies: { zod: '^4.0.0' },
    });

    expect(await extractLogicFunctionExternalDependencies(appPath)).toEqual({
      externalDependencies: [],
      errors: [],
      warnings: [],
    });
  });

  it('rejects a package that is not under dependencies', async () => {
    const appPath = await writeAppPackageJson({
      logicFunctionExternalDependencies: ['sharp'],
      dependencies: { zod: '^4.0.0' },
      optionalDependencies: { sharp: '^0.35.5' },
    });

    expect(await extractLogicFunctionExternalDependencies(appPath)).toEqual({
      errors: [
        'Logic function external dependency "sharp" must be listed under "dependencies" in package.json',
      ],
      warnings: [],
    });
  });

  it('warns when dependencies are installed without a declaration', async () => {
    const appPath = await writeAppPackageJson({
      dependencies: { zod: '^4.0.0' },
    });

    const { externalDependencies, errors, warnings } =
      await extractLogicFunctionExternalDependencies(appPath);

    expect(externalDependencies).toBeUndefined();
    expect(errors).toEqual([]);
    expect(warnings).toHaveLength(1);
  });

  it('stays silent when there is nothing to install', async () => {
    const appPath = await writeAppPackageJson({
      dependencies: { 'twenty-sdk': '^2.8.0' },
    });

    expect(await extractLogicFunctionExternalDependencies(appPath)).toEqual({
      errors: [],
      warnings: [],
    });
  });
});
