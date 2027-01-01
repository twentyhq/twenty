import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { resolveAppDerivedUniversalIdentifierHelpers } from '@/app/project/resolve-app-derived-universal-identifier-helpers';

const appPaths: string[] = [];

afterEach(async () => {
  await Promise.all(
    appPaths
      .splice(0)
      .map((appPath) => rm(appPath, { recursive: true, force: true })),
  );
});

const createApp = async (sdkDefineSource: string) => {
  const appPath = await mkdtemp(join(tmpdir(), 'twenty-pull-helpers-'));
  appPaths.push(appPath);
  await writeFile(join(appPath, 'package.json'), '{}');

  const sdkPath = join(appPath, 'node_modules/twenty-sdk');
  await mkdir(sdkPath, { recursive: true });
  await writeFile(
    join(sdkPath, 'package.json'),
    JSON.stringify({
      name: 'twenty-sdk',
      exports: { './define': './define.cjs' },
    }),
  );
  await writeFile(join(sdkPath, 'define.cjs'), sdkDefineSource);

  return appPath;
};

describe('resolveAppDerivedUniversalIdentifierHelpers', () => {
  it('returns the derivation helpers the app SDK exports as functions, and nothing else', async () => {
    const appPath = await createApp(
      `exports.getFieldUniversalIdentifier = () => 'field';
      exports.getSystemViewUniversalIdentifier = 'not a function';
      exports.defineObject = () => ({});`,
    );

    const helpers = resolveAppDerivedUniversalIdentifierHelpers(appPath);

    expect(Object.keys(helpers)).toEqual(['getFieldUniversalIdentifier']);
    expect(
      helpers.getFieldUniversalIdentifier?.({
        applicationUniversalIdentifier: 'application',
        objectUniversalIdentifier: 'object',
        name: 'createdAt',
      }),
    ).toBe('field');
  });

  it('returns no helper for an app SDK that predates them', async () => {
    const appPath = await createApp('exports.defineObject = () => ({});');

    expect(resolveAppDerivedUniversalIdentifierHelpers(appPath)).toEqual({});
  });
});
