import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { stop } from 'esbuild';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { bundleManifestModules } from '@/app/source/bundle-manifest-modules';
import { extractManifestFromFile } from '@/app/source/extract-manifest-from-file';

const definitionSource = (name: string) => `
import { shared } from './shared';

export default {
  success: true,
  config: { name: '${name}', shared },
  errors: [],
};
`;

describe('bundleManifestModules', () => {
  let appPath: string;

  beforeEach(async () => {
    appPath = await mkdtemp(join(tmpdir(), 'twenty-manifest-modules-'));
    await mkdir(join(appPath, 'src', 'nested'), { recursive: true });
    await writeFile(
      join(appPath, 'src', 'shared.ts'),
      "export const shared = 'shared';",
    );
    await writeFile(
      join(appPath, 'src', 'nested', 'shared.ts'),
      "export const shared = 'nested';",
    );
    await writeFile(join(appPath, 'src', 'a.ts'), definitionSource('a'));
    await writeFile(
      join(appPath, 'src', 'nested', 'a.ts'),
      definitionSource('nested-a'),
    );
  });

  afterEach(async () => rm(appPath, { recursive: true, force: true }));
  afterAll(async () => stop());

  it('bundles every file in one build, each with its own imports', async () => {
    const filePaths = [
      join(appPath, 'src', 'a.ts'),
      join(appPath, 'src', 'nested', 'a.ts'),
    ];

    const bundledCodeByFilePath = await bundleManifestModules({
      appPath,
      filePaths,
    });

    expect([...bundledCodeByFilePath.keys()].sort()).toEqual(filePaths.sort());

    const [first, second] = await Promise.all(
      filePaths.map((filePath) =>
        extractManifestFromFile({ appPath, filePath, bundledCodeByFilePath }),
      ),
    );

    expect([first.config, second.config]).toEqual([
      { name: 'a', shared: 'shared' },
      { name: 'nested-a', shared: 'nested' },
    ]);
  });

  it('returns nothing when one file fails, so each file is built alone', async () => {
    await writeFile(join(appPath, 'src', 'broken.ts'), "import './missing';");

    const bundledCodeByFilePath = await bundleManifestModules({
      appPath,
      filePaths: [
        join(appPath, 'src', 'a.ts'),
        join(appPath, 'src', 'broken.ts'),
      ],
    });

    expect(bundledCodeByFilePath.size).toBe(0);
  });
});
