import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { OUTPUT_DIR, type Manifest } from 'twenty-shared/application';

import { buildApplication } from '@/app/bundles/build-application';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

const buildLogicFunction = async (
  logicFunctionExternalDependencies?: string[],
): Promise<string> => {
  const appPath = await realpath(
    await mkdtemp(join(tmpdir(), 'external-dependencies-build-')),
  );

  roots.push(appPath);

  for (const [path, content] of Object.entries({
    'tsconfig.json': '{}',
    'package.json': '{"name":"external-dependencies-fixture"}',
    'src/function.ts':
      "import { resize } from 'native-image'; import { encode } from 'native-image/codecs'; import { label } from 'pure-library'; export const main = () => resize(encode(label));",
    'node_modules/native-image/package.json':
      '{"name":"native-image","main":"index.js"}',
    'node_modules/native-image/index.js':
      "exports.resize = (value) => 'resized by native-image ' + value;",
    'node_modules/native-image/codecs.js':
      "exports.encode = (value) => 'encoded by native-image ' + value;",
    'node_modules/pure-library/package.json':
      '{"name":"pure-library","main":"index.js"}',
    'node_modules/pure-library/index.js':
      "exports.label = 'inlined from pure-library';",
  })) {
    await mkdir(dirname(join(appPath, path)), { recursive: true });
    await writeFile(join(appPath, path), content);
  }

  const manifest: Manifest = {
    application: {
      universalIdentifier: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      displayName: 'External dependencies',
      description: '',
      defaultRoleUniversalIdentifier: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      packageJsonChecksum: '',
      yarnLockChecksum: null,
      logicFunctionExternalDependencies,
    },
    objects: [],
    fields: [],
    roles: [],
    permissionFlags: [],
    skills: [],
    agents: [],
    logicFunctions: [
      {
        universalIdentifier: 'function-id',
        sourceHandlerPath: 'src/function.ts',
        builtHandlerPath: 'src/function.mjs',
        builtHandlerChecksum: '',
        handlerName: 'main',
      },
    ],
    frontComponents: [],
    publicAssets: [],
    views: [],
    viewFields: [],
    navigationMenuItems: [],
    pageLayouts: [],
    pageLayoutTabs: [],
    pageLayoutWidgets: [],
    commandMenuItems: [],
    timelineActivityTypes: [],
    settingsMenuItems: [],
  };

  await buildApplication({
    appPath,
    manifest,
    filePaths: {
      logicFunctions: ['src/function.ts'],
      frontComponents: [],
      publicAssets: [],
    },
  });

  return readFile(join(appPath, OUTPUT_DIR, 'src/function.mjs'), 'utf-8');
};

describe('logic function external dependencies', { timeout: 30_000 }, () => {
  it('bundles every package when none is declared external', async () => {
    const builtCode = await buildLogicFunction();

    expect(builtCode).toContain('resized by native-image');
    expect(builtCode).toContain('encoded by native-image');
    expect(builtCode).toContain('inlined from pure-library');
  });

  it('leaves a declared package and its subpaths out of the bundle', async () => {
    const builtCode = await buildLogicFunction(['native-image']);

    expect(builtCode).not.toContain('resized by native-image');
    expect(builtCode).not.toContain('encoded by native-image');
    expect(builtCode).toMatch(/from\s*"native-image"/);
    expect(builtCode).toMatch(/from\s*"native-image\/codecs"/);
    expect(builtCode).toContain('inlined from pure-library');
  });
});
