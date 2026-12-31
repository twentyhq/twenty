import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  afterEach,
  assert,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { generateMessageId } from 'twenty-shared/i18n';

import { buildAndValidateManifest } from '@/app/manifest/build-and-validate-manifest';
import { buildManifest } from '@/app/manifest/manifest-build';
import { buildApplication } from '@/app/bundles/build-application';
import { manifestUpdateChecksums } from '@/app/manifest/manifest-update-checksums';
import {
  EMPTY_YARN_LOCK_CONTENT,
  getFieldUniversalIdentifier,
  getIndexFieldUniversalIdentifier,
  getInitialViewUniversalIdentifier,
  getInitialViewFieldUniversalIdentifier,
  getAgentTriggerUniversalIdentifier,
  getSystemViewFieldUniversalIdentifier,
  getSystemViewUniversalIdentifier,
  SYSTEM_VIEW_KEYS,
} from 'twenty-shared/application';
import { collectSourceFingerprints } from '@/app/pull/collect-source-fingerprints';
import { pullApplication } from '@/app/pull/pull-application';
import { writePullBase } from '@/app/pull/write-pull-base';
import { parseAppExport } from '@/app/parse-app-export';
import { readSourceIdentity } from '@/app/worker/read-source-identity';
const readAppIdentity = ({ appPath }: { appPath: string }) =>
  readSourceIdentity({ appPath, signal: new AbortController().signal });
import { type PullTarget as AppPullTarget } from '@/app/types/pull-target.type';
import { type ToolingResult as BuildResult } from '@/app/types/tooling-result.type';
import * as fileUtilities from '@/app/fs-utils';
import { type AppExportCoverageEntry } from '@/app/types/app-export.type';
import * as sourceScanner from '@/app/source/scan-project-source-files';
import { extractManifestFromFile } from '@/app/source/extract-manifest-from-file';
import { printString } from '@/app/pull/print-typescript-value';

const APPLICATION_IDENTIFIER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OBJECT_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const FIELD_IDENTIFIER = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const WORKSPACE_IDENTIFIER = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const OTHER_IDENTIFIER = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const INDEX_IDENTIFIER = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
const STANDALONE_FIELD_IDENTIFIER = 'abababab-abab-4aba-8aba-abababababab';
const STANDALONE_FIELD_PATH = 'src/fields/rating.ts';
const WORKFLOW_IDENTIFIER = 'acacacac-acac-4aca-8aca-acacacacacac';
const WORKFLOW_TRIGGER_IDENTIFIER = 'adadadad-adad-4ada-8ada-adadadadadad';
const WORKFLOW_STEP_IDENTIFIER = 'aeaeaeae-aeae-4aea-8aea-aeaeaeaeaeae';
const AGENT_IDENTIFIER = 'afafafaf-afaf-4afa-8afa-afafafafafaf';
const AGENT_TRIGGER_IDENTIFIER = 'bcbcbcbc-bcbc-4bcb-8bcb-bcbcbcbcbcbc';
const SKILL_IDENTIFIER = 'bdbdbdbd-bdbd-4bdb-8bdb-bdbdbdbdbdbd';
const TARGET: AppPullTarget = {
  apiUrl: 'https://example.test',
  workspaceId: WORKSPACE_IDENTIFIER,
};
const OBJECT_PATH = 'src/objects/pet.object.ts';
const BASE_PATH = '.twenty/cli/pull-base.json';
const APPLICATION_PATH = 'src/application.config.ts';
const CONSTANT_PATH = 'src/constants/universal-identifiers.ts';
const APPLICATION_EXPORT_COVERAGE_STATUSES = [
  'EXPORTED',
  'UNSUPPORTED',
  'FOREIGN_OWNED',
  'EXCLUDED',
  'ENGINE_DERIVED',
  'FUTURE_STATUS',
];

const createExport = ({
  includeObject = true,
  label = 'Pet',
  coverage = [],
}: {
  includeObject?: boolean;
  label?: string;
  coverage?: AppExportCoverageEntry[];
} = {}) => ({
  application: {
    universalIdentifier: APPLICATION_IDENTIFIER,
    displayName: 'Pets',
    sourceType: 'LOCAL',
  },
  manifest: {
    application: {
      universalIdentifier: APPLICATION_IDENTIFIER,
      displayName: 'Pets',
      description: '',
      defaultRoleUniversalIdentifier: OTHER_IDENTIFIER,
      packageJsonChecksum: 'package-json-checksum',
      yarnLockChecksum: null,
    },
    objects: includeObject
      ? [
          {
            universalIdentifier: OBJECT_IDENTIFIER,
            nameSingular: 'pet',
            namePlural: 'pets',
            labelSingular: label,
            labelPlural: 'Pets',
            labelIdentifierFieldMetadataUniversalIdentifier: FIELD_IDENTIFIER,
            fields: [
              {
                universalIdentifier: FIELD_IDENTIFIER,
                name: 'name',
                label: 'Name',
                type: 'TEXT',
              },
            ],
          },
        ]
      : [],
    fields: [],
    indexes: [],
    logicFunctions: [],
    frontComponents: [],
    permissionFlags: [],
    roles: [],
    skills: [],
    agents: [],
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
  },
  coverage,
  files: [],
});

const CODE_STEP_SOURCE = `export const main = async (params: { name: string }) => {
  return { greeting: \`Hello \${params.name}\` };
};
`;

type TestWorkflowStep = {
  universalIdentifier?: string;
  name: string;
  type: 'CODE' | 'EMPTY';
  input: Record<string, unknown>;
};

const createWorkflowExport = ({
  universalIdentifier = WORKFLOW_STEP_IDENTIFIER,
  ...step
}: TestWorkflowStep) => {
  const exported = createExport();

  return {
    ...exported,
    manifest: {
      ...exported.manifest,
      workflows: [
        {
          universalIdentifier: WORKFLOW_IDENTIFIER,
          name: 'Greet new pets',
          version: {
            trigger: {
              universalIdentifier: WORKFLOW_TRIGGER_IDENTIFIER,
              type: 'MANUAL',
              nextStepIds: [universalIdentifier],
            },
            steps: [{ universalIdentifier, nextStepIds: [], ...step }],
          },
        },
      ],
    },
  };
};

const createCodeStep = (code = CODE_STEP_SOURCE) => ({
  type: 'CODE' as const,
  input: { code, logicFunctionInput: { name: '{{trigger.name}}' } },
});

const sha256 = (content: string) =>
  createHash('sha256').update(content).digest('hex');

const requireSuccess = <TData>(result: BuildResult<TData>): TData => {
  expect(result.success, JSON.stringify(result)).toBe(true);
  if (!result.success) {
    throw new Error(result.error.message);
  }
  return result.data;
};

describe('programmatic application pull', { timeout: 30_000 }, () => {
  let appPath: string;
  const read = (relativePath: string) =>
    readFile(join(appPath, relativePath), 'utf8');
  const pull = async (
    applicationExport: unknown = createExport(),
    target = TARGET,
    signal?: AbortSignal,
  ) => {
    try {
      return await pullApplication({
        appPath,
        applicationExport: parseAppExport({
          value: applicationExport,
          universalIdentifier: APPLICATION_IDENTIFIER,
        }),
        target,
        signal: signal ?? new AbortController().signal,
      });
    } catch (error) {
      return {
        success: false as const,
        error: { code: 'PULL_FAILED', message: String(error) },
        diagnostics: [],
      };
    }
  };
  const recordAppliedBase = async () =>
    writePullBase({
      appPath,
      manifest: parseAppExport({
        value: createExport(),
        universalIdentifier: APPLICATION_IDENTIFIER,
      }).manifest,
      target: TARGET,
      sourceFingerprints: await collectSourceFingerprints(appPath),
      signal: new AbortController().signal,
    });
  const dropSourceFingerprints = async () => {
    const { sourceFingerprints: _sourceFingerprints, ...base } = JSON.parse(
      await read(BASE_PATH),
    );

    await writeFile(join(appPath, BASE_PATH), JSON.stringify(base));
  };
  const addStandaloneField = async () => {
    await mkdir(join(appPath, 'src/fields'), { recursive: true });
    await writeFile(
      join(appPath, STANDALONE_FIELD_PATH),
      `import { defineField, FieldType } from 'twenty-sdk/define';
export default defineField({
  universalIdentifier: '${STANDALONE_FIELD_IDENTIFIER}',
  objectUniversalIdentifier: '${OBJECT_IDENTIFIER}',
  name: 'rating',
  label: 'Rating',
  type: FieldType.NUMBER,
});
`,
    );
    const exported = createExport();
    exported.manifest.objects[0].fields.push({
      universalIdentifier: STANDALONE_FIELD_IDENTIFIER,
      name: 'rating',
      label: 'Rating',
      type: 'NUMBER',
    });
    return exported;
  };
  beforeEach(async () => {
    appPath = await mkdtemp(join(tmpdir(), 'twenty-sdk-pull-'));
    await mkdir(join(appPath, 'node_modules'));
    await symlink(
      resolve('../twenty-sdk'),
      join(appPath, 'node_modules/twenty-sdk'),
      'dir',
    );
    await symlink(
      resolve('../../node_modules/react'),
      join(appPath, 'node_modules/react'),
      'dir',
    );
    await symlink(
      resolve('../../node_modules/react-dom'),
      join(appPath, 'node_modules/react-dom'),
      'dir',
    );
    await writeFile(join(appPath, 'package.json'), '{"name":"pull-fixture"}\n');
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(appPath, { recursive: true, force: true });
  });

  const createAssetExport = (content = Buffer.from([0, 255, 128, 254])) => {
    const exported = createExport({ includeObject: false });
    return {
      ...exported,
      files: [
        {
          folder: 'public-asset',
          path: 'public/fonts/example.woff2',
          content: content.toString('base64'),
        },
      ],
    };
  };
  it('pulls binary assets exactly and keeps local edits until the remote changes', async () => {
    const assetPath = 'public/fonts/example.woff2';
    const remote = Buffer.from([0, 255, 128, 254]);
    const first = requireSuccess(await pull(createAssetExport(remote)));
    expect(first.writes).toContainEqual(
      expect.objectContaining({ kind: 'publicAsset', relativePath: assetPath }),
    );
    expect(await readFile(join(appPath, assetPath))).toEqual(remote);
    const local = Buffer.from([129, 0, 1]);
    await writeFile(join(appPath, assetPath), local);
    expect(
      requireSuccess(await pull(createAssetExport(remote))).writes,
    ).toEqual([]);
    expect(await readFile(join(appPath, assetPath))).toEqual(local);
    const updated = Buffer.from([0, 253, 1]);
    const next = requireSuccess(await pull(createAssetExport(updated)));
    expect(next.overwrittenLocalChanges).toContainEqual({
      universalIdentifier: `public-asset/${assetPath}`,
      relativePath: assetPath,
    });
    expect(await readFile(join(appPath, assetPath))).toEqual(updated);
  });
  it('does not remove local public assets absent from the export', async () => {
    requireSuccess(await pull(createAssetExport()));
    requireSuccess(await pull(createExport({ includeObject: false })));
    expect(await readFile(join(appPath, 'public/fonts/example.woff2'))).toEqual(
      Buffer.from([0, 255, 128, 254]),
    );
  });
  it('refuses a public asset through a symlink before reading or writing it', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'twenty-public-assets-'));
    try {
      await symlink(outside, join(appPath, 'public'), 'dir');
      const result = await pull(createAssetExport());
      expect(result.success).toBe(false);
      expect(await readdir(outside)).toEqual([]);
    } finally {
      await rm(outside, { recursive: true, force: true });
    }
  });

  const componentIdentifier = 'fefefefe-fefe-4efe-8efe-fefefefefefe';
  const componentPath = 'src/front-components/hello.front-component.tsx';
  const createComponentExport = ({
    label = 'Hello',
    checksum = label,
  }: { label?: string; checksum?: string } = {}) => {
    const exported = createExport({ includeObject: false });
    const content = `import { defineFrontComponent } from 'twenty-sdk/define';
const Hello = () => <div>${label}</div>;
export default defineFrontComponent({ universalIdentifier: '${componentIdentifier}', name: 'Hello', component: Hello });
`;
    return {
      ...exported,
      manifest: {
        ...exported.manifest,
        frontComponents: [
          {
            universalIdentifier: componentIdentifier,
            name: 'Hello',
            componentName: 'Hello',
            sourceComponentPath: componentPath,
            builtComponentPath: componentPath.replace('.tsx', '.mjs'),
            builtComponentChecksum: checksum,
          },
        ],
      },
      files: [{ folder: 'source', path: componentPath, content }],
      coverage: [
        {
          metadataName: 'frontComponent',
          universalIdentifier: componentIdentifier,
          status: 'EXPORTED',
          reason: null,
        },
      ],
    };
  };

  it('restores original frontend TSX and preserves local edits when the remote source is unchanged', async () => {
    const exported = createComponentExport();
    expect(requireSuccess(await pull(exported)).writes).toContainEqual(
      expect.objectContaining({
        kind: 'frontComponent',
        relativePath: componentPath,
      }),
    );
    expect(await read(componentPath)).toBe(exported.files[0].content);
    const localContent = exported.files[0].content.replace(
      '<div>Hello</div>',
      '<div>Local edit</div>',
    );
    await writeFile(join(appPath, componentPath), localContent);
    expect(requireSuccess(await pull(exported)).writes).toEqual([]);
    expect(await read(componentPath)).toBe(localContent);
    const remote = createComponentExport({ label: 'Remote edit' });
    const data = requireSuccess(await pull(remote));
    expect(await read(componentPath)).toBe(remote.files[0].content);
    expect(data.overwrittenLocalChanges).toContainEqual({
      universalIdentifier: componentIdentifier,
      relativePath: componentPath,
    });
  });

  it('restores component source without requiring its imported local files', async () => {
    const exported = createComponentExport();
    exported.files[0].content = exported.files[0].content.replace(
      'const Hello = () => <div>Hello</div>;',
      "import { Hello } from './helper';",
    );
    requireSuccess(await pull(exported));
    expect(await read(componentPath)).toBe(exported.files[0].content);
    await expect(read('src/front-components/helper.tsx')).rejects.toMatchObject(
      {
        code: 'ENOENT',
      },
    );
  });

  const createImportedComponentExport = (message = 'Hello from helper') => {
    const exported = createComponentExport();
    const sources = {
      [componentPath]: exported.files[0].content.replace(
        'const Hello = () => <div>Hello</div>;',
        "import { greeting } from '@app/helper'; import './style.css'; const Hello = () => <div>{greeting}</div>;",
      ),
      'src/helper.ts': `import type { Greeting } from './types'; export const greeting: Greeting = '${message}';`,
      'src/types.ts': 'export type Greeting = string;',
      'src/front-components/style.css': '@import "./nested.css";',
      'src/front-components/nested.css':
        '.logo { background: url("./logo.png"); }',
      'src/front-components/logo.png': Buffer.from([0, 255, 128, 1]),
      'tsconfig.json': JSON.stringify({ extends: './config/base.json' }),
      'config/base.json': JSON.stringify({
        compilerOptions: {
          jsx: 'react-jsx',
          moduleResolution: 'bundler',
          module: 'esnext',
          paths: { '@app/*': ['../src/*'] },
        },
      }),
    };
    return {
      ...exported,
      manifest: {
        ...exported.manifest,
        frontComponents: exported.manifest.frontComponents.map((component) => ({
          ...component,
          sourceFiles: Object.entries(sources).map(([filePath, content]) => ({
            filePath,
            checksum: createHash('md5').update(content).digest('hex'),
          })),
        })),
      },
      files: Object.entries(sources).map(([path, content]) => ({
        folder: 'source',
        path,
        content: Buffer.from(content).toString('base64'),
        encoding: 'base64',
      })),
    };
  };
  it('round trips imported frontend sources, aliases, types, nested CSS and binary files through a rebuild', async () => {
    const exported = createImportedComponentExport();
    requireSuccess(await pull(exported));
    await writeFile(join(appPath, 'yarn.lock'), EMPTY_YARN_LOCK_CONTENT);
    const builtManifest = await buildAndValidateManifest(appPath);
    assert(builtManifest.success, JSON.stringify(builtManifest));
    const built = await buildApplication({
      appPath,
      manifest: builtManifest.manifest,
      filePaths: builtManifest.filePaths,
    });
    const manifest = manifestUpdateChecksums({
      manifest: builtManifest.manifest,
      ...built,
    });
    expect(manifest.frontComponents[0].sourceFiles).toEqual(
      [...exported.manifest.frontComponents[0].sourceFiles].sort(
        (first, second) => first.filePath.localeCompare(second.filePath),
      ),
    );
    for (const file of exported.files) {
      expect(await readFile(join(appPath, file.path))).toEqual(
        Buffer.from(file.content, 'base64'),
      );
    }
    expect(
      await read('.twenty/output/' + componentPath.replace('.tsx', '.mjs')),
    ).toContain('Hello from helper');
    const localHelper = 'export const greeting = "local edit";';
    await writeFile(join(appPath, 'src/helper.ts'), localHelper);
    expect(requireSuccess(await pull(exported)).writes).toEqual([]);
    expect(await read('src/helper.ts')).toBe(localHelper);
    const updated = requireSuccess(
      await pull(createImportedComponentExport('Remote update')),
    );
    expect(updated.overwrittenLocalChanges).toContainEqual({
      universalIdentifier: 'source/src/helper.ts',
      relativePath: 'src/helper.ts',
    });
    expect(await read('src/helper.ts')).toContain('Remote update');
  });
  const createFunctionExport = (message = 'Hello from a shared helper') => {
    const exported = createExport({ includeObject: false });
    const entries = [
      {
        universalIdentifier: '12345678-1234-4234-8234-123456789abc',
        name: 'greet',
        sourceHandlerPath: 'src/functions/greet.ts',
      },
      {
        universalIdentifier: '23456789-1234-4234-8234-123456789abc',
        name: 'farewell',
        sourceHandlerPath: 'src/functions/farewell.ts',
      },
    ];
    const sources: Record<string, string> = {
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          module: 'esnext',
          moduleResolution: 'bundler',
          paths: { '@app/*': ['./src/*'] },
        },
      }),
      'src/shared/message.ts': `import type { Message } from './types'; export const message: Message = '${message}';`,
      'src/shared/types.ts': 'export type Message = string;',
      ...Object.fromEntries(
        entries.map((entry) => [
          entry.sourceHandlerPath,
          `import { defineLogicFunction } from 'twenty-sdk/define';
import { message } from '@app/shared/message';
const handler = async () => message;
export default defineLogicFunction({ universalIdentifier: '${entry.universalIdentifier}', name: '${entry.name}', timeoutSeconds: 15, handler });`,
        ]),
      ),
    };
    return {
      ...exported,
      manifest: {
        ...exported.manifest,
        logicFunctions: entries.map((entry) => ({
          ...entry,
          handlerName: 'handler',
          timeoutSeconds: 15,
          builtHandlerPath: entry.sourceHandlerPath.replace('.ts', '.mjs'),
          builtHandlerChecksum: 'bundle-checksum',
          sourceFiles: Object.entries(sources)
            .filter(
              ([path]) =>
                !entries.some(
                  (other) =>
                    other.sourceHandlerPath === path && other !== entry,
                ),
            )
            .map(([filePath, content]) => ({
              filePath,
              checksum: createHash('md5').update(content).digest('hex'),
            })),
        })),
      },
      coverage: entries.map((entry) => ({
        metadataName: 'logicFunction',
        universalIdentifier: entry.universalIdentifier,
        status: 'EXPORTED',
        reason: null,
      })),
      files: Object.entries(sources).map(([path, content]) => ({
        folder: 'source',
        path,
        content,
      })),
    };
  };
  it('pulls two logic functions with a shared helper, rebuilds their inventories and preserves local edits', async () => {
    const exported = createFunctionExport();
    const first = requireSuccess(await pull(exported));
    expect(
      first.writes.filter((write) => write.kind === 'logicFunction'),
    ).toHaveLength(2);
    expect(
      first.writes.filter(
        (write) => write.relativePath === 'src/shared/message.ts',
      ),
    ).toHaveLength(1);
    await writeFile(join(appPath, 'yarn.lock'), EMPTY_YARN_LOCK_CONTENT);
    const builtManifest = await buildAndValidateManifest(appPath);
    assert(builtManifest.success, JSON.stringify(builtManifest));
    const built = await buildApplication({
      appPath,
      manifest: builtManifest.manifest,
      filePaths: builtManifest.filePaths,
    });
    const manifest = manifestUpdateChecksums({
      manifest: builtManifest.manifest,
      ...built,
    });
    for (const logicFunction of manifest.logicFunctions) {
      const original = exported.manifest.logicFunctions.find(
        (entry) =>
          entry.universalIdentifier === logicFunction.universalIdentifier,
      )!;
      expect(logicFunction.sourceFiles).toEqual(
        [...original.sourceFiles].sort((first, second) =>
          first.filePath.localeCompare(second.filePath),
        ),
      );
      expect(
        await read('.twenty/output/' + logicFunction.builtHandlerPath),
      ).toContain('Hello from a shared helper');
    }
    const local = (await read('src/functions/greet.ts')).replace(
      'timeoutSeconds: 15',
      'timeoutSeconds: 20',
    );
    await writeFile(join(appPath, 'src/functions/greet.ts'), local);
    await writeFile(
      join(appPath, 'src/shared/message.ts'),
      'export const message = "local edit";',
    );
    expect(requireSuccess(await pull(exported)).writes).toEqual([]);
    expect(await read('src/functions/greet.ts')).toBe(local);
    const updated = requireSuccess(
      await pull(createFunctionExport('Updated on the server')),
    );
    expect(updated.overwrittenLocalChanges).toContainEqual({
      universalIdentifier: 'source/src/shared/message.ts',
      relativePath: 'src/shared/message.ts',
    });
    expect(await read('src/functions/greet.ts')).toBe(local);
  });
  it('refuses to delete a definition still imported by a surviving function', async () => {
    const exported = createFunctionExport();
    const [surviving, removed] = exported.manifest.logicFunctions;
    const removedFile = exported.files.find(
      (file) => file.path === removed.sourceHandlerPath,
    )!;
    const survivingFile = exported.files.find(
      (file) => file.path === surviving.sourceHandlerPath,
    )!;
    removedFile.content += '\nexport const helper = "shared";';
    survivingFile.content = `import { helper } from './farewell';\n${survivingFile.content.replace('async () => message', 'async () => message + helper')}`;
    for (const definition of exported.manifest.logicFunctions) {
      definition.sourceFiles = exported.files.map((file) => ({
        filePath: file.path,
        checksum: createHash('md5').update(file.content).digest('hex'),
      }));
    }
    requireSuccess(await pull(exported));
    const previousBase = await read(BASE_PATH);
    const result = await pull({
      ...exported,
      manifest: { ...exported.manifest, logicFunctions: [surviving] },
      coverage: exported.coverage.filter(
        (entry) => entry.universalIdentifier !== removed.universalIdentifier,
      ),
    });
    expect(result).toMatchObject({ success: false });
    expect(await read(removed.sourceHandlerPath)).toBe(removedFile.content);
    expect(await read(surviving.sourceHandlerPath)).toBe(survivingFile.content);
    expect(await read(BASE_PATH)).toBe(previousBase);
  });
  it('preserves a function omitted with a coverage gap, then removes it when remotely deleted', async () => {
    const exported = createFunctionExport();
    requireSuccess(await pull(exported));
    const missing = createExport({ includeObject: false });
    missing.coverage = [
      {
        metadataName: 'logicFunction',
        universalIdentifier:
          exported.manifest.logicFunctions[0].universalIdentifier,
        status: 'UNSUPPORTED',
        reason: 'source inventory is missing',
      },
    ];
    requireSuccess(await pull(missing));
    expect(await read('src/functions/greet.ts')).toContain(
      'defineLogicFunction',
    );
    await expect(read('src/functions/farewell.ts')).rejects.toMatchObject({
      code: 'ENOENT',
    });
    requireSuccess(await pull(createExport({ includeObject: false })));
    await expect(read('src/functions/greet.ts')).rejects.toMatchObject({
      code: 'ENOENT',
    });
  });
  it('preserves unchanged imported definitions and refuses competing metadata regeneration', async () => {
    requireSuccess(await pull());
    const objectSource =
      (await read(OBJECT_PATH)) + '\nexport const greeting = "Pet";\n';
    await writeFile(join(appPath, OBJECT_PATH), objectSource);
    const exported = createImportedComponentExport();
    exported.manifest.objects = createExport().manifest.objects;
    exported.files.push({
      folder: 'source',
      path: OBJECT_PATH,
      content: Buffer.from(objectSource).toString('base64'),
      encoding: 'base64',
    });
    exported.manifest.frontComponents[0].sourceFiles.push({
      filePath: OBJECT_PATH,
      checksum: createHash('md5').update(objectSource).digest('hex'),
    });
    const result = requireSuccess(await pull(exported));
    expect(
      result.writes.some((write) => write.relativePath === OBJECT_PATH),
    ).toBe(false);
    expect(await read(OBJECT_PATH)).toBe(objectSource);
    expect(requireSuccess(await pull(exported)).writes).toEqual([]);

    exported.manifest.objects = createExport({
      label: 'Changed in workspace',
    }).manifest.objects;
    expect(await pull(exported)).toMatchObject({
      success: false,
      error: { code: 'CONFLICT' },
    });
    expect(await read(OBJECT_PATH)).toBe(objectSource);
  });

  it('refuses helper collisions before changing any files', async () => {
    await mkdir(join(appPath, 'src'), { recursive: true });
    await writeFile(join(appPath, 'src/helper.ts'), 'unrelated local file');
    expect(await pull(createImportedComponentExport())).toMatchObject({
      success: false,
      error: { code: 'CONFLICT' },
    });
    expect(await read('src/helper.ts')).toBe('unrelated local file');
    await expect(read(componentPath)).rejects.toMatchObject({ code: 'ENOENT' });
  });
  it('refuses an imported source symlink before accessing its destination', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'twenty-helper-outside-'));
    try {
      await mkdir(join(appPath, 'src'), { recursive: true });
      await writeFile(join(outside, 'helper.ts'), 'outside original');
      await symlink(join(outside, 'helper.ts'), join(appPath, 'src/helper.ts'));
      expect((await pull(createImportedComponentExport())).success).toBe(false);
      expect(await readFile(join(outside, 'helper.ts'), 'utf8')).toBe(
        'outside original',
      );
      await expect(read(componentPath)).rejects.toMatchObject({
        code: 'ENOENT',
      });
    } finally {
      await rm(outside, { recursive: true, force: true });
    }
  });

  it('builds a pulled component and includes the edited source and bundle in the apply artifacts', async () => {
    const exported = createComponentExport();
    requireSuccess(await pull(exported));
    await writeFile(
      join(appPath, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { jsx: 'react-jsx' } }),
    );
    await writeFile(join(appPath, 'yarn.lock'), EMPTY_YARN_LOCK_CONTENT);
    const build = async () => {
      const result = await buildAndValidateManifest(appPath);
      assert(result.success, JSON.stringify(result));
      const { builtFileInfos } = await buildApplication({
        appPath,
        manifest: result.manifest,
        filePaths: result.filePaths,
      });
      return {
        manifest: manifestUpdateChecksums({
          manifest: result.manifest,
          builtFileInfos,
        }),
        builtFileInfos,
      };
    };
    const first = await build();
    expect(first.manifest.frontComponents[0]).toMatchObject({
      universalIdentifier: componentIdentifier,
      sourceComponentPath: componentPath,
      componentName: 'Hello',
    });
    expect([...first.builtFileInfos.values()]).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fileFolder: 'source',
          sourcePath: componentPath,
        }),
        expect.objectContaining({
          fileFolder: 'built-front-component',
          builtPath: '.twenty/output/' + componentPath.replace('.tsx', '.mjs'),
        }),
      ]),
    );
    await writeFile(
      join(appPath, componentPath),
      exported.files[0].content.replace(
        '<div>Hello</div>',
        '<div>Edited after pull</div>',
      ),
    );
    const second = await build();
    expect(second.manifest.frontComponents[0].builtComponentChecksum).not.toBe(
      first.manifest.frontComponents[0].builtComponentChecksum,
    );
  });

  it('pulls source-only changes even when the compiled checksum is unchanged', async () => {
    const exported = createComponentExport();
    requireSuccess(await pull(exported));
    const updated = createComponentExport();
    updated.files[0].content += '// Maintainer note\n';
    requireSuccess(await pull(updated));
    expect(await read(componentPath)).toBe(updated.files[0].content);
  });

  it('pulls source-only changes and reports local edits with Windows paths and an apply baseline', async () => {
    const exported = createComponentExport();
    requireSuccess(await pull(exported));
    const base = JSON.parse(await read(BASE_PATH));
    await writeFile(
      join(appPath, BASE_PATH),
      JSON.stringify({ ...base, remoteSourceFingerprints: undefined }),
    );
    await writeFile(
      join(appPath, componentPath),
      exported.files[0].content + '// Local edit\n',
    );
    const scan = sourceScanner.scanProjectSourceFiles;
    vi.spyOn(sourceScanner, 'scanProjectSourceFiles').mockImplementation(
      async (...options) =>
        (await scan(...options)).map((file) => ({
          ...file,
          relativePath: file.relativePath.split('/').join('\\'),
        })),
    );
    const updated = createComponentExport();
    updated.files[0].content += '// Remote edit\n';
    const result = requireSuccess(await pull(updated));
    expect(await read(componentPath)).toBe(updated.files[0].content);
    expect(result.overwrittenLocalChanges).toContainEqual({
      universalIdentifier: componentIdentifier,
      relativePath: componentPath,
    });
  });

  it('does not reuse stale fingerprints when a component moves back to an earlier remote path', async () => {
    const original = createComponentExport();
    requireSuccess(await pull(original));
    const moved = createComponentExport({ label: 'Moved' });
    const movedPath = 'src/front-components/moved.tsx';
    moved.manifest.frontComponents[0].sourceComponentPath = movedPath;
    moved.files[0].path = movedPath;
    requireSuccess(await pull(moved));
    expect(await read(componentPath)).toBe(moved.files[0].content);
    expect(
      Object.keys(JSON.parse(await read(BASE_PATH)).remoteSourceFingerprints),
    ).toEqual([movedPath]);
    requireSuccess(await pull(original));
    expect(await read(componentPath)).toBe(original.files[0].content);
    expect(
      Object.keys(JSON.parse(await read(BASE_PATH)).remoteSourceFingerprints),
    ).toEqual([componentPath]);
  });

  it('keeps an unsupported component, then removes its local file only after confirmed remote deletion', async () => {
    requireSuccess(await pull(createComponentExport()));
    const unsupported = createExport({
      includeObject: false,
      coverage: [
        {
          metadataName: 'frontComponent',
          universalIdentifier: componentIdentifier,
          status: 'UNSUPPORTED',
          reason: 'source file is missing',
        },
      ],
    });
    expect(requireSuccess(await pull(unsupported)).deletions).toEqual([]);
    expect(await read(componentPath)).toContain('defineFrontComponent');
    expect(
      Object.keys(JSON.parse(await read(BASE_PATH)).remoteSourceFingerprints),
    ).toEqual([componentPath]);
    expect(
      requireSuccess(await pull(createExport({ includeObject: false })))
        .deletions,
    ).toContainEqual({
      universalIdentifier: componentIdentifier,
      relativePath: componentPath,
    });
  });

  it('fails atomically when a frontend source destination belongs to another local file', async () => {
    await mkdir(join(appPath, 'src/front-components'), { recursive: true });
    await writeFile(
      join(appPath, componentPath),
      'export const localWork = true;',
    );
    const result = await pull(createComponentExport());
    expect(result.success).toBe(false);
    expect(await read(componentPath)).toBe('export const localWork = true;');
    expect(await fileUtilities.pathExists(join(appPath, BASE_PATH))).toBe(
      false,
    );
  });

  it('writes source and a normalized target-bound base, without returning source contents', async () => {
    const data = requireSuccess(
      await pull(createExport(), {
        apiUrl: 'https://EXAMPLE.test/',
        workspaceId: WORKSPACE_IDENTIFIER.toUpperCase(),
      }),
    );
    expect(data.base.status).toBe('missing');
    expect(data.writes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ relativePath: OBJECT_PATH }),
      ]),
    );
    expect(data.writes.every((write) => !('content' in write))).toBe(true);
    expect(await read(OBJECT_PATH)).toContain("labelSingular: 'Pet'");
    expect(JSON.parse(await read(BASE_PATH))).toMatchObject({
      version: 2,
      target: TARGET,
      applicationUniversalIdentifier: APPLICATION_IDENTIFIER,
    });
    expect(await readdir(join(appPath, '.twenty/cli'))).toEqual([
      'pull-base.json',
    ]);
  });
  it.each([
    { hasBase: true, uppercaseIdentifier: false },
    { hasBase: false, uppercaseIdentifier: false },
    { hasBase: true, uppercaseIdentifier: true },
  ])(
    'keeps standalone fields separate, base: $hasBase, uppercase identifier: $uppercaseIdentifier',
    async ({ hasBase, uppercaseIdentifier }) => {
      requireSuccess(await pull());
      const exported = await addStandaloneField();
      if (uppercaseIdentifier) {
        await writeFile(
          join(appPath, STANDALONE_FIELD_PATH),
          (await read(STANDALONE_FIELD_PATH)).replace(
            STANDALONE_FIELD_IDENTIFIER,
            STANDALONE_FIELD_IDENTIFIER.toUpperCase(),
          ),
        );
      }
      const originalField = await read(STANDALONE_FIELD_PATH);

      if (hasBase) {
        await writePullBase({
          appPath,
          manifest: exported.manifest,
          target: TARGET,
          sourceFingerprints: await collectSourceFingerprints(appPath),
          signal: new AbortController().signal,
        });
      } else {
        await rm(join(appPath, BASE_PATH));
      }
      exported.manifest.objects[0].labelSingular = 'Changed remotely';

      const result = requireSuccess(await pull(exported));
      expect(result.skipped).toEqual([]);
      expect(result.deletions).toEqual([]);
      expect(await read(OBJECT_PATH)).toContain('Changed remotely');
      expect(await read(OBJECT_PATH)).toContain(FIELD_IDENTIFIER);
      expect(await read(OBJECT_PATH)).not.toContain(
        STANDALONE_FIELD_IDENTIFIER,
      );
      if (hasBase) {
        expect(await read(STANDALONE_FIELD_PATH)).toBe(originalField);
      }
      expect(JSON.parse(await read(BASE_PATH)).manifest).toEqual(
        exported.manifest,
      );
      expect(requireSuccess(await pull(exported)).writes).toEqual([]);

      await writeFile(
        join(appPath, STANDALONE_FIELD_PATH),
        (await read(STANDALONE_FIELD_PATH)).replace('Rating', 'Local rating'),
      );
      exported.manifest.objects[0].fields[1].label = 'Remote rating';

      const fieldUpdate = requireSuccess(await pull(exported));
      expect(fieldUpdate.writes).toEqual([
        expect.objectContaining({ relativePath: STANDALONE_FIELD_PATH }),
      ]);
      expect(fieldUpdate.overwrittenLocalChanges).toEqual([
        {
          universalIdentifier: STANDALONE_FIELD_IDENTIFIER,
          relativePath: STANDALONE_FIELD_PATH,
        },
      ]);
      expect(await read(STANDALONE_FIELD_PATH)).toContain('Remote rating');
      expect(requireSuccess(await pull(exported)).writes).toEqual([]);
    },
  );
  it('repairs an already duplicated standalone field even when the export is unchanged', async () => {
    requireSuccess(await pull());
    const exported = await addStandaloneField();
    await rm(join(appPath, STANDALONE_FIELD_PATH));
    requireSuccess(await pull(exported));
    await addStandaloneField();

    const repaired = requireSuccess(await pull(exported));

    expect(repaired.skipped).toEqual([]);
    expect(repaired.writes).toEqual([
      expect.objectContaining({ relativePath: OBJECT_PATH }),
    ]);
    expect(await read(OBJECT_PATH)).not.toContain(STANDALONE_FIELD_IDENTIFIER);
    expect(await readdir(join(appPath, 'src/fields'))).toEqual(['rating.ts']);
    expect(await read(STANDALONE_FIELD_PATH)).toContain(
      STANDALONE_FIELD_IDENTIFIER,
    );
    expect(requireSuccess(await pull(exported)).writes).toEqual([]);
  });
  it('preserves covered standalone fields and removes confirmed remote deletions', async () => {
    requireSuccess(await pull());
    const exported = await addStandaloneField();
    requireSuccess(await pull(exported));
    const originalField = await read(STANDALONE_FIELD_PATH);
    const withoutField = createExport({
      label: 'Changed remotely',
      coverage: [
        {
          metadataName: 'fieldMetadata',
          universalIdentifier: STANDALONE_FIELD_IDENTIFIER,
          status: 'UNSUPPORTED',
          reason: 'unsupported field',
        },
      ],
    });

    expect(requireSuccess(await pull(withoutField)).deletions).toEqual([]);
    expect(await read(STANDALONE_FIELD_PATH)).toBe(originalField);
    const removed = requireSuccess(
      await pull({ ...withoutField, coverage: [] }),
    );
    expect(removed.deletions).toEqual([
      {
        universalIdentifier: STANDALONE_FIELD_IDENTIFIER,
        relativePath: STANDALONE_FIELD_PATH,
      },
    ]);
    await expect(read(STANDALONE_FIELD_PATH)).rejects.toThrow();
  });
  it('reads identity while unrelated definitions cannot build', async () => {
    requireSuccess(await pull());
    await writeFile(
      join(appPath, 'src/broken.object.ts'),
      "import 'missing-dependency'; export default defineObject({",
    );
    expect(
      requireSuccess(await readAppIdentity({ appPath })).application,
    ).toEqual({
      universalIdentifier: APPLICATION_IDENTIFIER,
      displayName: 'Pets',
    });
  });
  it('returns no identity for an empty project', async () => {
    expect(requireSuccess(await readAppIdentity({ appPath }))).toEqual({
      application: null,
    });
  });
  it('rejects ambiguous or unreadable application declarations before writing', async () => {
    requireSuccess(await pull());
    const base = await read(BASE_PATH);
    await writeFile(
      join(appPath, 'src/second.ts'),
      await read('src/application.config.ts'),
    );
    expect(await pull()).toMatchObject({
      success: false,
      error: { code: 'PULL_FAILED' },
    });
    await rm(join(appPath, 'src/second.ts'));
    await writeFile(
      join(appPath, 'src/application.config.ts'),
      "import 'missing-package'; export default defineApplication({ universalIdentifier: 'broken' });",
    );
    expect(await readAppIdentity({ appPath })).toMatchObject({
      success: false,
      error: { code: 'IDENTITY_READ_FAILED' },
    });
    expect(await pull()).toMatchObject({ success: false });
    expect(await read(BASE_PATH)).toBe(base);
  });
  it('rejects a different application and accepts the same UUID in uppercase', async () => {
    requireSuccess(await pull());
    const source = await read(CONSTANT_PATH);
    await writeFile(
      join(appPath, CONSTANT_PATH),
      source.replace(APPLICATION_IDENTIFIER, OTHER_IDENTIFIER),
    );
    expect(await pull()).toMatchObject({
      success: false,
      error: {
        code: 'PULL_FAILED',
        message: expect.stringContaining('different directory'),
      },
    });
    await writeFile(
      join(appPath, CONSTANT_PATH),
      source.replace(
        APPLICATION_IDENTIFIER,
        APPLICATION_IDENTIFIER.toUpperCase(),
      ),
    );
    requireSuccess(await pull());
  });
  it('keeps local edits until the remote changes, then reports their overwrite', async () => {
    requireSuccess(await pull());
    const local = (await read(OBJECT_PATH)).replace(
      "labelSingular: 'Pet'",
      "labelSingular: 'My local pet'",
    );
    await writeFile(join(appPath, OBJECT_PATH), local);
    expect(requireSuccess(await pull()).writes).toEqual([]);
    expect(await read(OBJECT_PATH)).toBe(local);
    const changed = requireSuccess(
      await pull(createExport({ label: 'Remote pet' })),
    );
    expect(changed.overwrittenLocalChanges).toEqual([
      { universalIdentifier: OBJECT_IDENTIFIER, relativePath: OBJECT_PATH },
    ]);
    expect(await read(OBJECT_PATH)).toContain("labelSingular: 'Remote pet'");
  });
  it('does not report untouched generated files as conflicting edits', async () => {
    requireSuccess(await pull());
    expect(
      requireSuccess(await pull(createExport({ label: 'Remote pet' })))
        .overwrittenLocalChanges,
    ).toEqual([]);
  });
  it('does not report a hand-written file that is unchanged since apply fingerprinted it', async () => {
    requireSuccess(await pull());
    await writeFile(
      join(appPath, OBJECT_PATH),
      (await read(OBJECT_PATH)).replace(
        "labelSingular: 'Pet'",
        'labelSingular: "Pet"',
      ),
    );
    await recordAppliedBase();
    const changed = requireSuccess(
      await pull(createExport({ label: 'Remote pet' })),
    );
    expect(changed.overwrittenLocalChanges).toEqual([]);
    expect(await read(OBJECT_PATH)).toContain("labelSingular: 'Remote pet'");
  });
  it('reports an edit made after apply fingerprinted the file', async () => {
    requireSuccess(await pull());
    await recordAppliedBase();
    await writeFile(
      join(appPath, OBJECT_PATH),
      (await read(OBJECT_PATH)).replace(
        "labelSingular: 'Pet'",
        "labelSingular: 'My local pet'",
      ),
    );
    expect(
      requireSuccess(await pull(createExport({ label: 'Remote pet' })))
        .overwrittenLocalChanges,
    ).toEqual([
      { universalIdentifier: OBJECT_IDENTIFIER, relativePath: OBJECT_PATH },
    ]);
  });
  it('carries fingerprints across pulls, updating rewritten files and dropping deleted ones', async () => {
    requireSuccess(await pull());
    await recordAppliedBase();
    const applied = JSON.parse(await read(BASE_PATH)).sourceFingerprints;
    requireSuccess(await pull(createExport({ label: 'Remote pet' })));
    const pulled = JSON.parse(await read(BASE_PATH)).sourceFingerprints;
    expect(pulled[OBJECT_PATH]).toBe(sha256(await read(OBJECT_PATH)));
    expect(pulled[OBJECT_PATH]).not.toBe(applied[OBJECT_PATH]);
    expect(pulled['src/application.config.ts']).toBe(
      applied['src/application.config.ts'],
    );
    requireSuccess(await pull(createExport({ includeObject: false })));
    expect(
      JSON.parse(await read(BASE_PATH)).sourceFingerprints,
    ).not.toHaveProperty([OBJECT_PATH]);
  });
  it.each(APPLICATION_EXPORT_COVERAGE_STATUSES)(
    'preserves a base entity still mentioned by %s coverage',
    async (status) => {
      requireSuccess(await pull());
      const original = await read(OBJECT_PATH);
      const data = requireSuccess(
        await pull(
          createExport({
            includeObject: false,
            coverage: [
              {
                metadataName: 'objectMetadata',
                universalIdentifier: OBJECT_IDENTIFIER,
                status,
                reason: null,
              },
            ],
          }),
        ),
      );
      expect(data.deletions).toEqual([]);
      expect(await read(OBJECT_PATH)).toBe(original);
    },
  );
  it('preserves an index skipped because its object is no longer exported', async () => {
    const exported = createExport();
    const index = {
      universalIdentifier: INDEX_IDENTIFIER,
      objectUniversalIdentifier: OBJECT_IDENTIFIER,
      isUnique: false,
      fields: [{ fieldUniversalIdentifier: FIELD_IDENTIFIER }],
    };
    const withIndex = {
      ...exported,
      manifest: { ...exported.manifest, indexes: [index] },
    };
    const first = requireSuccess(await pull(withIndex));
    const indexPath = first.writes.find(
      (write) => write.kind === 'index',
    )?.relativePath;
    if (!indexPath) {
      throw new Error('Missing index fixture');
    }
    const before = await read(indexPath);
    const result = requireSuccess(
      await pull({
        ...withIndex,
        manifest: { ...withIndex.manifest, objects: [] },
      }),
    );
    expect(result.skipped).toEqual([
      expect.objectContaining({ universalIdentifier: INDEX_IDENTIFIER }),
    ]);
    expect(
      result.deletions.every(
        (deletion) => deletion.universalIdentifier !== INDEX_IDENTIFIER,
      ),
    ).toBe(true);
    expect(await read(indexPath)).toBe(before);
  });

  it.each(['covered', 'covered-windows', 'no-base', 'confirmed-deletion'])(
    'preserves nested definitions unless their remote deletion is confirmed: %s',
    async (scenario) => {
      const originalExport = createExport();
      originalExport.manifest.objects[0].fields.push({
        universalIdentifier: OTHER_IDENTIFIER,
        name: 'note',
        label: 'Note',
        type: 'TEXT',
      });
      requireSuccess(await pull(originalExport));
      const original = await read(OBJECT_PATH);
      const changed = createExport({ label: 'Changed remotely' });

      if (scenario.startsWith('covered')) {
        changed.coverage.push({
          metadataName: 'fieldMetadata',
          universalIdentifier: OTHER_IDENTIFIER,
          status: 'UNSUPPORTED',
          reason: 'unsupported relation',
        });
      }
      if (scenario === 'no-base') {
        await rm(join(appPath, BASE_PATH));
      }
      if (scenario === 'covered-windows') {
        const scan = sourceScanner.scanProjectSourceFiles;
        vi.spyOn(sourceScanner, 'scanProjectSourceFiles').mockImplementation(
          async (...options) =>
            (await scan(...options)).map((file) => ({
              ...file,
              relativePath: file.relativePath.split('/').join('\\'),
            })),
        );
      }

      const result = requireSuccess(await pull(changed));

      if (scenario === 'confirmed-deletion') {
        expect(result.skipped).toEqual([]);
        expect(await read(OBJECT_PATH)).not.toContain(OTHER_IDENTIFIER);
        expect(await read(OBJECT_PATH)).toContain('Changed remotely');
      } else {
        expect(await read(OBJECT_PATH)).toBe(original);
        expect(result.skipped).toContainEqual({
          kind: 'object',
          universalIdentifier: OBJECT_IDENTIFIER,
          reason: expect.stringContaining(OTHER_IDENTIFIER),
        });
      }
    },
  );
  it('retries a skipped replacement and applies a later confirmed nested deletion', async () => {
    const originalExport = createExport();
    originalExport.manifest.objects[0].fields.push({
      universalIdentifier: OTHER_IDENTIFIER,
      name: 'note',
      label: 'Note',
      type: 'TEXT',
    });
    requireSuccess(await pull(originalExport));
    const original = await read(OBJECT_PATH);
    const partialExport = createExport({
      label: 'Changed remotely',
      coverage: [
        {
          metadataName: 'fieldMetadata',
          universalIdentifier: OTHER_IDENTIFIER,
          status: 'UNSUPPORTED',
          reason: 'unsupported field',
        },
      ],
    });
    partialExport.manifest.application.displayName = 'Changed application';

    requireSuccess(await pull(partialExport));
    expect(await read(OBJECT_PATH)).toBe(original);
    const localApplication = (await read('src/application.config.ts')).replace(
      'Changed application',
      'Locally edited application',
    );
    await writeFile(
      join(appPath, 'src/application.config.ts'),
      localApplication,
    );

    const repeated = requireSuccess(await pull(partialExport));
    expect(repeated.skipped).toContainEqual(
      expect.objectContaining({ universalIdentifier: OBJECT_IDENTIFIER }),
    );
    expect(repeated.writes).toEqual([]);

    const completed = requireSuccess(
      await pull({ ...partialExport, coverage: [] }),
    );
    expect(completed.writes).toEqual([
      expect.objectContaining({ relativePath: OBJECT_PATH }),
    ]);
    expect(completed.skipped).toEqual([]);
    expect(completed.overwrittenLocalChanges).toEqual([]);
    expect(await read(OBJECT_PATH)).toContain('Changed remotely');
    expect(await read(OBJECT_PATH)).not.toContain(OTHER_IDENTIFIER);
    expect(await read('src/application.config.ts')).toBe(localApplication);
    expect(
      requireSuccess(await pull({ ...partialExport, coverage: [] })).writes,
    ).toEqual([]);
  });

  it('retries a skipped file without a prior base once its local-only child is removed', async () => {
    requireSuccess(await pull());
    const sourceWithoutChild = await read(OBJECT_PATH);
    const originalExport = createExport();
    originalExport.manifest.objects[0].fields.push({
      universalIdentifier: OTHER_IDENTIFIER,
      name: 'note',
      label: 'Note',
      type: 'TEXT',
    });
    requireSuccess(await pull(originalExport));
    await rm(join(appPath, BASE_PATH));
    const changed = createExport({ label: 'Changed remotely' });
    expect(requireSuccess(await pull(changed)).skipped).toHaveLength(1);

    await writeFile(join(appPath, OBJECT_PATH), sourceWithoutChild);

    const result = requireSuccess(await pull(changed));
    expect(result.writes).toContainEqual(
      expect.objectContaining({ relativePath: OBJECT_PATH }),
    );
    expect(result.skipped).toEqual([]);
    expect(await read(OBJECT_PATH)).toContain('Changed remotely');
  });

  it('retries a skipped application declaration without a prior base', async () => {
    requireSuccess(await pull());
    const applicationPath = 'src/application.config.ts';
    const originalApplication = await read(applicationPath);
    await writeFile(
      join(appPath, applicationPath),
      originalApplication.replace(
        "displayName: 'Pets',",
        `displayName: 'Pets', postInstallLogicFunction: { universalIdentifier: '${OTHER_IDENTIFIER}' },`,
      ),
    );
    await rm(join(appPath, BASE_PATH));
    const changed = createExport();
    changed.manifest.application.displayName = 'Changed remotely';

    expect(requireSuccess(await pull(changed)).skipped).toContainEqual(
      expect.objectContaining({
        universalIdentifier: APPLICATION_IDENTIFIER,
      }),
    );
    await writeFile(join(appPath, applicationPath), originalApplication);

    const result = requireSuccess(await pull(changed));
    expect(result.skipped).toEqual([]);
    expect(result.writes).toContainEqual(
      expect.objectContaining({ relativePath: applicationPath }),
    );
    expect(await read(applicationPath)).toContain('Changed remotely');
  });

  it('writes workflows, keeps them while unchanged or unsupported and removes confirmed remote deletions', async () => {
    const workflowPath = 'src/workflows/greet-new-pets.workflow.ts';
    const workflow = {
      universalIdentifier: WORKFLOW_IDENTIFIER,
      name: 'Greet new pets',
      version: {
        trigger: {
          universalIdentifier: WORKFLOW_TRIGGER_IDENTIFIER,
          type: 'DATABASE_EVENT',
          nextStepIds: [WORKFLOW_STEP_IDENTIFIER],
          settings: {
            action: 'created',
            filter: {
              stepFilterGroups: [{ id: 'group', logicalOperator: 'AND' }],
              stepFilters: [
                {
                  id: 'filter',
                  operand: 'IS_NOT_EMPTY',
                  stepFilterGroupId: 'group',
                  stepOutputKey: '{{trigger.properties.after.name}}',
                  type: 'TEXT',
                  value: '',
                },
              ],
            },
            objectUniversalIdentifier: OBJECT_IDENTIFIER,
          },
        },
        steps: [
          {
            universalIdentifier: WORKFLOW_STEP_IDENTIFIER,
            name: 'Greet',
            type: 'HTTP_REQUEST',
            nextStepIds: [],
            input: { method: 'GET', url: 'https://example.test/greet' },
          },
        ],
      },
    };
    const withWorkflow = (value: typeof workflow) => {
      const exported = createExport();

      return {
        ...exported,
        manifest: { ...exported.manifest, workflows: [value] },
      };
    };

    const created = requireSuccess(await pull(withWorkflow(workflow)));
    expect(created.writes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          relativePath: workflowPath,
          kind: 'workflow',
        }),
      ]),
    );
    expect(await read(workflowPath)).toContain(
      'operand: ViewFilterOperand.IS_NOT_EMPTY,',
    );

    const localEdit = (await read(workflowPath)).replace(
      "name: 'Greet',",
      "name: 'Greet',\n",
    );
    await writeFile(join(appPath, workflowPath), localEdit);
    expect(requireSuccess(await pull(withWorkflow(workflow))).writes).toEqual(
      [],
    );
    expect(await read(workflowPath)).toBe(localEdit);

    const renamed = { ...workflow, name: 'Welcome new pets' };
    const changed = requireSuccess(await pull(withWorkflow(renamed)));
    expect(changed.writes).toEqual([
      expect.objectContaining({
        relativePath: workflowPath,
        isRegeneration: true,
      }),
    ]);
    expect(await read(workflowPath)).toContain("name: 'Welcome new pets',");

    const unsupported = createExport({
      coverage: [
        {
          metadataName: 'workflow',
          universalIdentifier: WORKFLOW_IDENTIFIER,
          status: 'UNSUPPORTED',
          reason: 'workflow changed in the workflow builder',
        },
      ],
    });
    const kept = requireSuccess(await pull(unsupported));
    expect(kept.deletions).toEqual([]);
    expect(await read(workflowPath)).toContain("name: 'Welcome new pets',");

    const removed = requireSuccess(await pull(createExport()));
    expect(removed.deletions).toEqual([
      { universalIdentifier: WORKFLOW_IDENTIFIER, relativePath: workflowPath },
    ]);
    await expect(read(workflowPath)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it.each(['pull', 'build'])(
    'does not execute workspace code steps during a later %s',
    async (operation) => {
      const markerPath = join(appPath, 'code-step-executed');
      const source = `import { writeFileSync } from 'node:fs';
writeFileSync(${JSON.stringify(markerPath)}, 'executed');
const defineSkill = (config) => ({ success: true, config, errors: [] });
export default defineSkill({ universalIdentifier: '${SKILL_IDENTIFIER}', name: 'Not a local skill' });
export const main = async () => ({});
`;
      const withCodeStep = createWorkflowExport({
        name: 'Format name',
        ...createCodeStep(source),
      });
      const codeStepPath = 'src/workflows/greet-new-pets/format-name.code.ts';
      requireSuccess(await pull(withCodeStep));
      expect(await read(codeStepPath)).toBe(source);
      await expect(readFile(markerPath)).rejects.toMatchObject({
        code: 'ENOENT',
      });

      if (operation === 'pull') {
        requireSuccess(await pull(withCodeStep));
      } else {
        const result = await buildManifest(appPath);
        await expect(readFile(markerPath)).rejects.toMatchObject({
          code: 'ENOENT',
        });
        expect(result.errors).toEqual([]);
        expect(result.manifest?.skills).toEqual([]);
        expect(
          result.manifest?.workflows?.[0].version.steps[0].input,
        ).toMatchObject({
          code: source,
        });
      }
      await expect(readFile(markerPath)).rejects.toMatchObject({
        code: 'ENOENT',
      });
      requireSuccess(await pull(createExport()));
      await expect(read(codeStepPath)).rejects.toMatchObject({
        code: 'ENOENT',
      });
    },
  );

  describe('application identifier constant', () => {
    const nameIdentifier = getFieldUniversalIdentifier({
      applicationUniversalIdentifier: APPLICATION_IDENTIFIER,
      objectUniversalIdentifier: OBJECT_IDENTIFIER,
      name: 'name',
    });
    const createRoleExport = ({
      label = 'Admin',
      displayName = 'Pets',
    }: { label?: string; displayName?: string } = {}) => {
      const exported = createExport();
      const [petObject] = exported.manifest.objects;

      return {
        ...exported,
        manifest: {
          ...exported.manifest,
          application: { ...exported.manifest.application, displayName },
          objects: [
            {
              ...petObject,
              labelIdentifierFieldMetadataUniversalIdentifier: nameIdentifier,
              fields: petObject.fields.map((field) => ({
                ...field,
                universalIdentifier: nameIdentifier,
              })),
            },
          ],
          roles: [
            {
              universalIdentifier: OTHER_IDENTIFIER,
              label,
              description: '',
              recordsPermissions: {
                objects: [
                  {
                    objectUniversalIdentifier: OBJECT_IDENTIFIER,
                    uneditableFields: [nameIdentifier],
                  },
                ],
              },
            },
          ],
        },
      };
    };
    const rolePath = 'src/roles/admin.role.ts';
    const importRoleInApplication = async (source: string) =>
      writeFile(
        join(appPath, APPLICATION_PATH),
        `import role from './roles/admin.role';\n${source.replace(
          '  displayName:',
          '  defaultRoleUniversalIdentifier: role.config.universalIdentifier,\n  displayName:',
        )}`,
      );

    it('lets the application definition import a pulled definition', async () => {
      requireSuccess(await pull(createRoleExport()));

      expect(await read(CONSTANT_PATH)).toBe(
        `export const APPLICATION_UNIVERSAL_IDENTIFIER =\n  '${APPLICATION_IDENTIFIER}';\n`,
      );
      expect(await read(APPLICATION_PATH)).toContain(
        'universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,',
      );

      await importRoleInApplication(await read(APPLICATION_PATH));
      requireSuccess(await pull(createRoleExport({ label: 'Owner' })));

      expect(await read(rolePath)).toContain(
        "import { APPLICATION_UNIVERSAL_IDENTIFIER } from '../constants/universal-identifiers';",
      );
      expect((await buildManifest(appPath)).errors).toEqual([]);
      requireSuccess(await pull(createRoleExport({ label: 'Admin' })));
    });

    it('keeps literals when the application definition holds the identifier and imports other files', async () => {
      await mkdir(join(appPath, 'src/roles'), { recursive: true });
      await importRoleInApplication(
        `import { defineApplication } from 'twenty-sdk/define';
export default defineApplication({
  universalIdentifier: '${APPLICATION_IDENTIFIER}',
  displayName: 'Pets',
  description: '',
});
`,
      );
      await writeFile(
        join(appPath, rolePath),
        `import { defineRole } from 'twenty-sdk/define';
export default defineRole({
  universalIdentifier: '${OTHER_IDENTIFIER}',
  label: 'Admin',
  description: '',
});
`,
      );
      requireSuccess(await pull(createRoleExport({ label: 'Owner' })));

      expect(await read(rolePath)).toContain(`'${nameIdentifier}'`);
      expect((await buildManifest(appPath)).errors).toEqual([]);
      requireSuccess(await pull(createRoleExport({ label: 'Admin' })));
    });

    it('reuses the constant an existing application definition imports and never rewrites it', async () => {
      const constantPath = 'src/identifiers.ts';
      const constantSource = `export const APPLICATION_UNIVERSAL_IDENTIFIER = '${APPLICATION_IDENTIFIER}';
export const LOCAL_CONSTANT = 'local';
`;
      await mkdir(join(appPath, 'src'));
      await writeFile(join(appPath, constantPath), constantSource);
      await writeFile(
        join(appPath, APPLICATION_PATH),
        `import { defineApplication } from 'twenty-sdk/define';
import { APPLICATION_UNIVERSAL_IDENTIFIER } from 'src/identifiers';
export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: 'Pets',
  description: '',
});
`,
      );
      await writeFile(
        join(appPath, 'tsconfig.json'),
        '{"compilerOptions":{"paths":{"src/*":["./src/*"]}}}',
      );

      requireSuccess(await pull(createRoleExport()));
      requireSuccess(await pull(createRoleExport({ displayName: 'Animals' })));

      expect(await read(rolePath)).toContain(
        "import { APPLICATION_UNIVERSAL_IDENTIFIER } from '../identifiers';",
      );
      const applicationSource = await read(APPLICATION_PATH);
      expect(applicationSource).toContain("displayName: 'Animals'");
      expect(applicationSource).toContain(
        'universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,',
      );
      expect(await read(constantPath)).toBe(constantSource);
      await expect(read(CONSTANT_PATH)).rejects.toMatchObject({
        code: 'ENOENT',
      });
      expect((await buildManifest(appPath)).errors).toEqual([]);
    });

    it('imports an existing application definition that holds the identifier and imports only the SDK', async () => {
      await mkdir(join(appPath, 'src'));
      await writeFile(
        join(appPath, APPLICATION_PATH),
        `import { defineApplication } from 'twenty-sdk/define';
export default defineApplication({
  universalIdentifier: '${APPLICATION_IDENTIFIER}',
  displayName: 'Pets',
  description: '',
});
`,
      );
      requireSuccess(await pull(createRoleExport()));

      expect(await read(rolePath)).toContain(
        "import application from '../application.config';",
      );
      await expect(read(CONSTANT_PATH)).rejects.toMatchObject({
        code: 'ENOENT',
      });
      expect((await buildManifest(appPath)).errors).toEqual([]);
    });

    it('leaves an unrelated file at the default constant path untouched', async () => {
      const unrelatedSource = "export const UNRELATED = 'unrelated';\n";
      await mkdir(join(appPath, 'src/constants'), { recursive: true });
      await writeFile(join(appPath, CONSTANT_PATH), unrelatedSource);

      requireSuccess(await pull(createRoleExport()));

      expect(await read(CONSTANT_PATH)).toBe(unrelatedSource);
      expect(await read(APPLICATION_PATH)).toContain(
        "from './constants/application-universal-identifier';",
      );
      expect((await buildManifest(appPath)).errors).toEqual([]);
    });
  });

  it('writes identifiers derived from the application identifier as helper calls that follow another application identifier', async () => {
    const otherApplicationIdentifier = '12121212-1212-4121-8121-121212121212';
    const deriveViewIdentifiers = (applicationUniversalIdentifier: string) => {
      const createdAt = getFieldUniversalIdentifier({
        applicationUniversalIdentifier,
        objectUniversalIdentifier: OBJECT_IDENTIFIER,
        name: 'createdAt',
      });
      const initialView = getInitialViewUniversalIdentifier({
        viewApplicationUniversalIdentifier: applicationUniversalIdentifier,
        objectUniversalIdentifier: OBJECT_IDENTIFIER,
      });
      const viewField = getInitialViewFieldUniversalIdentifier({
        applicationUniversalIdentifier,
        viewUniversalIdentifier: initialView,
        fieldMetadataUniversalIdentifier: createdAt,
      });

      const systemView = getSystemViewUniversalIdentifier({
        objectMetadataApplicationUniversalIdentifier:
          applicationUniversalIdentifier,
        objectUniversalIdentifier: OBJECT_IDENTIFIER,
        viewKey: SYSTEM_VIEW_KEYS.INDEX,
      });
      const systemViewField = getSystemViewFieldUniversalIdentifier({
        fieldMetadataApplicationUniversalIdentifier:
          applicationUniversalIdentifier,
        viewUniversalIdentifier: systemView,
        fieldMetadataUniversalIdentifier: createdAt,
      });

      return { createdAt, initialView, viewField, systemView, systemViewField };
    };
    const source = deriveViewIdentifiers(APPLICATION_IDENTIFIER);
    const exported = createExport();
    const withDerivedIdentifiers = {
      ...exported,
      manifest: {
        ...exported.manifest,
        views: [
          {
            universalIdentifier: source.initialView,
            name: 'All Pets',
            objectUniversalIdentifier: OBJECT_IDENTIFIER,
            type: 'TABLE',
            fields: [
              {
                universalIdentifier: source.viewField,
                fieldMetadataUniversalIdentifier: source.createdAt,
                position: 0,
              },
            ],
          },
        ],
        viewFields: [
          {
            universalIdentifier: source.systemViewField,
            viewUniversalIdentifier: source.systemView,
            fieldMetadataUniversalIdentifier: source.createdAt,
            position: 0,
          },
        ],
      },
    };

    const pulled = requireSuccess(await pull(withDerivedIdentifiers));
    const viewWrite = pulled.writes.find(
      (write) => write.universalIdentifier === source.initialView,
    );
    assert(viewWrite);
    const viewSource = await read(viewWrite.relativePath);

    expect(viewSource).toContain(
      "import { APPLICATION_UNIVERSAL_IDENTIFIER } from '../constants/universal-identifiers';",
    );
    expect(viewSource).not.toContain(APPLICATION_IDENTIFIER);
    expect(viewSource).not.toContain(source.createdAt);

    const systemViewFieldWrite = pulled.writes.find(
      (write) => write.universalIdentifier === source.systemViewField,
    );
    assert(systemViewFieldWrite);
    const systemViewFieldSource = await read(systemViewFieldWrite.relativePath);

    expect(systemViewFieldSource).toContain(
      'getSystemViewFieldUniversalIdentifier({',
    );
    expect(systemViewFieldSource).not.toContain(APPLICATION_IDENTIFIER);
    expect(systemViewFieldSource).not.toContain(source.systemView);
    expect(systemViewFieldSource).not.toContain(source.createdAt);

    const sourceBuild = await buildManifest(appPath);
    expect(sourceBuild.errors).toEqual([]);
    expect(sourceBuild.manifest?.views).toMatchObject([
      {
        universalIdentifier: source.initialView,
        fields: [
          {
            universalIdentifier: source.viewField,
            fieldMetadataUniversalIdentifier: source.createdAt,
          },
        ],
      },
    ]);
    expect(sourceBuild.manifest?.viewFields).toMatchObject([
      {
        universalIdentifier: source.systemViewField,
        viewUniversalIdentifier: source.systemView,
        fieldMetadataUniversalIdentifier: source.createdAt,
      },
    ]);

    await writeFile(
      join(appPath, CONSTANT_PATH),
      (await read(CONSTANT_PATH)).replace(
        APPLICATION_IDENTIFIER,
        otherApplicationIdentifier,
      ),
    );
    const target = deriveViewIdentifiers(otherApplicationIdentifier);
    const targetBuild = await buildManifest(appPath);

    expect(targetBuild.errors).toEqual([]);
    expect(targetBuild.manifest?.views).toMatchObject([
      {
        universalIdentifier: target.initialView,
        fields: [
          {
            universalIdentifier: target.viewField,
            fieldMetadataUniversalIdentifier: target.createdAt,
          },
        ],
      },
    ]);
    expect(targetBuild.manifest?.viewFields).toMatchObject([
      {
        universalIdentifier: target.systemViewField,
        viewUniversalIdentifier: target.systemView,
        fieldMetadataUniversalIdentifier: target.createdAt,
      },
    ]);
  });

  it('pulls a changed index back from another workspace after its application identifier is swapped', async () => {
    const otherApplicationIdentifier = '12121212-1212-4121-8121-121212121212';
    const indexIdentifier = 'cdcdcdcd-cdcd-4cdc-8cdc-cdcdcdcdcdcd';
    const pullIndex = async ({
      applicationUniversalIdentifier,
      isUnique,
      workspaceId,
    }: {
      applicationUniversalIdentifier: string;
      isUnique: boolean;
      workspaceId: string;
    }) => {
      const exported = createExport();

      return pullApplication({
        appPath,
        applicationExport: parseAppExport({
          value: {
            ...exported,
            application: {
              ...exported.application,
              universalIdentifier: applicationUniversalIdentifier,
            },
            manifest: {
              ...exported.manifest,
              application: {
                ...exported.manifest.application,
                universalIdentifier: applicationUniversalIdentifier,
              },
              indexes: [
                {
                  universalIdentifier: indexIdentifier,
                  objectUniversalIdentifier: OBJECT_IDENTIFIER,
                  indexType: 'BTREE',
                  isUnique,
                  fields: [
                    {
                      universalIdentifier: getIndexFieldUniversalIdentifier({
                        applicationUniversalIdentifier,
                        indexUniversalIdentifier: indexIdentifier,
                        fieldUniversalIdentifier: FIELD_IDENTIFIER,
                      }),
                      fieldUniversalIdentifier: FIELD_IDENTIFIER,
                    },
                  ],
                },
              ],
            },
          },
          universalIdentifier: applicationUniversalIdentifier,
        }),
        target: { ...TARGET, workspaceId },
        signal: new AbortController().signal,
      });
    };

    requireSuccess(
      await pullIndex({
        applicationUniversalIdentifier: APPLICATION_IDENTIFIER,
        isUnique: false,
        workspaceId: WORKSPACE_IDENTIFIER,
      }),
    );

    await writeFile(
      join(appPath, CONSTANT_PATH),
      (await read(CONSTANT_PATH)).replace(
        APPLICATION_IDENTIFIER,
        otherApplicationIdentifier,
      ),
    );

    const pulledBack = requireSuccess(
      await pullIndex({
        applicationUniversalIdentifier: otherApplicationIdentifier,
        isUnique: true,
        workspaceId: '34343434-3434-4343-8343-343434343434',
      }),
    );

    expect(pulledBack.skipped).toEqual([]);
    expect((await buildManifest(appPath)).manifest?.indexes).toMatchObject([
      { universalIdentifier: indexIdentifier, isUnique: true },
    ]);
  });

  it('writes the source of a code step next to its workflow, which reads it back', async () => {
    const workflowPath = 'src/workflows/greet-new-pets.workflow.ts';
    const codeStepPath = 'src/workflows/greet-new-pets/format-name.code.ts';
    const source = CODE_STEP_SOURCE;
    const withCodeStep = createWorkflowExport({
      name: 'Format name',
      ...createCodeStep(),
    });

    const created = requireSuccess(await pull(withCodeStep));
    expect(created.writes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ relativePath: workflowPath }),
        expect.objectContaining({
          relativePath: codeStepPath,
          universalIdentifier: WORKFLOW_STEP_IDENTIFIER,
          isRegeneration: false,
        }),
      ]),
    );
    expect(await read(codeStepPath)).toBe(source);

    const extracted = await extractManifestFromFile({
      appPath,
      filePath: join(appPath, workflowPath),
    });
    expect(extracted.errors).toEqual([]);
    expect(extracted.config).toEqual(withCodeStep.manifest.workflows[0]);

    expect(requireSuccess(await pull(withCodeStep)).writes).toEqual([]);

    const renamedPath = 'src/workflows/greet-new-pets/shout-name.code.ts';
    const renamed = requireSuccess(
      await pull(
        createWorkflowExport({ name: 'Shout name', ...createCodeStep() }),
      ),
    );
    expect(renamed.writes).toEqual([
      expect.objectContaining({ relativePath: workflowPath }),
      expect.objectContaining({ relativePath: renamedPath }),
    ]);
    expect(renamed.deletions).toEqual([
      {
        universalIdentifier: WORKFLOW_STEP_IDENTIFIER,
        relativePath: codeStepPath,
      },
    ]);
    expect(await read(renamedPath)).toBe(source);

    const unsupported = requireSuccess(
      await pull(
        createExport({
          coverage: [
            {
              metadataName: 'workflow',
              universalIdentifier: WORKFLOW_IDENTIFIER,
              status: 'UNSUPPORTED',
              reason: 'code step not yet migrated to inline source',
            },
          ],
        }),
      ),
    );
    expect(unsupported.deletions).toEqual([]);
    expect(await read(renamedPath)).toBe(source);

    const replaced = requireSuccess(
      await pull(
        createWorkflowExport({
          universalIdentifier: OTHER_IDENTIFIER,
          name: 'Wait',
          type: 'EMPTY',
          input: {},
        }),
      ),
    );
    expect(replaced.deletions).toEqual([
      {
        universalIdentifier: WORKFLOW_STEP_IDENTIFIER,
        relativePath: renamedPath,
      },
    ]);
    await expect(read(codeStepPath)).rejects.toMatchObject({ code: 'ENOENT' });
    await expect(read(renamedPath)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('reports locally edited code step files without fingerprints and never writes over unrelated files', async () => {
    const unrelatedPath = 'src/workflows/greet-new-pets/format-name.code.ts';
    const codeStepPath = `src/workflows/greet-new-pets/${WORKFLOW_STEP_IDENTIFIER.slice(0, 8)}-format-name.code.ts`;
    const unrelated = 'export const unrelated = true;\n';

    await mkdir(join(appPath, 'src/workflows/greet-new-pets'), {
      recursive: true,
    });
    await writeFile(join(appPath, unrelatedPath), unrelated);

    requireSuccess(
      await pull(
        createWorkflowExport({ name: 'Format name', ...createCodeStep() }),
      ),
    );
    expect(await read(codeStepPath)).toBe(CODE_STEP_SOURCE);
    expect(await read(unrelatedPath)).toBe(unrelated);

    await dropSourceFingerprints();
    await writeFile(
      join(appPath, codeStepPath),
      CODE_STEP_SOURCE.replace('Hello', 'Hi'),
    );

    const remoteSource = CODE_STEP_SOURCE.replace('Hello', 'Welcome');
    const changed = requireSuccess(
      await pull(
        createWorkflowExport({
          name: 'Format name',
          ...createCodeStep(remoteSource),
        }),
      ),
    );

    expect(changed.writes).toContainEqual(
      expect.objectContaining({
        relativePath: codeStepPath,
        isRegeneration: true,
      }),
    );
    expect(changed.deletions).toEqual([]);
    expect(changed.overwrittenLocalChanges).toEqual([
      {
        universalIdentifier: WORKFLOW_STEP_IDENTIFIER,
        relativePath: codeStepPath,
      },
    ]);
    expect(await read(codeStepPath)).toBe(remoteSource);
    expect(await read(unrelatedPath)).toBe(unrelated);
  });

  it('reports a workflow file pointing at a renamed code step file as edited', async () => {
    const workflowPath = 'src/workflows/greet-new-pets.workflow.ts';
    const codeStepPath = 'src/workflows/greet-new-pets/format-name.code.ts';
    const renamedPath = 'src/workflows/greet-new-pets/renamed.code.ts';

    requireSuccess(
      await pull(
        createWorkflowExport({ name: 'Format name', ...createCodeStep() }),
      ),
    );
    await writeFile(
      join(appPath, workflowPath),
      (await read(workflowPath)).replace(
        "'format-name.code.ts'",
        "'renamed.code.ts'",
      ),
    );
    await writeFile(join(appPath, renamedPath), CODE_STEP_SOURCE);
    await rm(join(appPath, codeStepPath));
    await dropSourceFingerprints();

    const changed = requireSuccess(
      await pull(
        createWorkflowExport({
          name: 'Format name',
          ...createCodeStep(CODE_STEP_SOURCE.replace('Hello', 'Welcome')),
        }),
      ),
    );

    expect(changed.overwrittenLocalChanges).toEqual([
      { universalIdentifier: WORKFLOW_IDENTIFIER, relativePath: workflowPath },
    ]);
  });

  it('removes the code step file of a step that no longer reads it locally', async () => {
    const workflowPath = 'src/workflows/greet-new-pets.workflow.ts';
    const codeStepPath = 'src/workflows/greet-new-pets/format-name.code.ts';

    requireSuccess(
      await pull(
        createWorkflowExport({ name: 'Format name', ...createCodeStep() }),
      ),
    );
    await writeFile(
      join(appPath, workflowPath),
      (await read(workflowPath)).replace(
        "readFileSync(join(__dirname, 'greet-new-pets', 'format-name.code.ts'), 'utf8')",
        printString('export const main = async () => ({});'),
      ),
    );

    const replaced = requireSuccess(
      await pull(
        createWorkflowExport({
          universalIdentifier: OTHER_IDENTIFIER,
          name: 'Wait',
          type: 'EMPTY',
          input: {},
        }),
      ),
    );

    expect(replaced.deletions).toContainEqual({
      universalIdentifier: WORKFLOW_STEP_IDENTIFIER,
      relativePath: codeStepPath,
    });
    await expect(read(codeStepPath)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('does not report a workflow file holding its code step source inline as edited', async () => {
    const workflowPath = 'src/workflows/greet-new-pets.workflow.ts';
    const codeStepFolder = 'src/workflows/greet-new-pets';

    requireSuccess(
      await pull(
        createWorkflowExport({ name: 'Format name', ...createCodeStep() }),
      ),
    );
    await writeFile(
      join(appPath, workflowPath),
      (await read(workflowPath))
        .replace(
          "import { readFileSync } from 'node:fs';\nimport { join } from 'node:path';\n",
          '',
        )
        .replace(
          "readFileSync(join(__dirname, 'greet-new-pets', 'format-name.code.ts'), 'utf8')",
          printString(CODE_STEP_SOURCE),
        ),
    );
    await rm(join(appPath, codeStepFolder), { recursive: true });

    await dropSourceFingerprints();

    const changed = requireSuccess(
      await pull(
        createWorkflowExport({
          name: 'Format name',
          ...createCodeStep(CODE_STEP_SOURCE.replace('Hello', 'Welcome')),
        }),
      ),
    );

    expect(changed.writes).toContainEqual(
      expect.objectContaining({
        relativePath: workflowPath,
        isRegeneration: true,
      }),
    );
    expect(changed.overwrittenLocalChanges).toEqual([]);
  });

  it('writes agents and skills, keeps them while unchanged or unsupported and removes confirmed remote deletions', async () => {
    const agentPath = 'src/agents/pet-groomer.agent.ts';
    const skillPath = 'src/skills/grooming-tips.skill.ts';
    const agent = {
      universalIdentifier: AGENT_IDENTIFIER,
      name: 'pet-groomer',
      label: 'Pet Groomer',
      prompt: 'Plan the grooming of new pets.',
      responseFormat: { type: 'text' },
      roleUniversalIdentifier: OTHER_IDENTIFIER,
      triggers: [
        {
          universalIdentifier: AGENT_TRIGGER_IDENTIFIER,
          type: 'DATABASE_EVENT',
          settings: { eventName: 'pet.created' },
        },
      ],
    };
    const skill = {
      universalIdentifier: SKILL_IDENTIFIER,
      name: 'grooming-tips',
      label: 'Grooming Tips',
      content: 'Brush first.\nThen bathe.',
    };
    const withAgentAndSkill = ({
      agentManifest = agent,
      coverage = [],
    }: {
      agentManifest?: typeof agent;
      coverage?: AppExportCoverageEntry[];
    } = {}) => {
      const exported = createExport({ coverage });

      return {
        ...exported,
        manifest: {
          ...exported.manifest,
          agents: [agentManifest],
          skills: [skill],
        },
      };
    };

    const created = requireSuccess(await pull(withAgentAndSkill()));
    expect(created.writes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ relativePath: agentPath, kind: 'agent' }),
        expect.objectContaining({ relativePath: skillPath, kind: 'skill' }),
      ]),
    );
    expect(await read(agentPath)).toContain(
      "import { defineAgent } from 'twenty-sdk/define';",
    );
    expect(await read(agentPath)).toContain("eventName: 'pet.created',");
    expect(await read(skillPath)).toContain(
      "content: 'Brush first.\\nThen bathe.',",
    );

    const localEdit = (await read(agentPath)).replace(
      "label: 'Pet Groomer',",
      "label: 'Pet Groomer',\n",
    );
    await writeFile(join(appPath, agentPath), localEdit);
    expect(requireSuccess(await pull(withAgentAndSkill())).writes).toEqual([]);
    expect(await read(agentPath)).toBe(localEdit);

    const changed = requireSuccess(
      await pull(
        withAgentAndSkill({
          agentManifest: { ...agent, prompt: 'Groom every pet weekly.' },
        }),
      ),
    );
    expect(changed.writes).toEqual([
      expect.objectContaining({
        relativePath: agentPath,
        isRegeneration: true,
      }),
    ]);
    expect(await read(agentPath)).toContain(
      "prompt: 'Groom every pet weekly.',",
    );

    const unsupported = createExport({
      coverage: [
        {
          metadataName: 'agent',
          universalIdentifier: AGENT_IDENTIFIER,
          status: 'UNSUPPORTED',
          reason:
            'agent with values a definition cannot express: modelConfiguration',
        },
        {
          metadataName: 'skill',
          universalIdentifier: SKILL_IDENTIFIER,
          status: 'UNSUPPORTED',
          reason: 'skill deactivated in this workspace',
        },
      ],
    });
    const kept = requireSuccess(await pull(unsupported));
    expect(kept.deletions).toEqual([]);
    expect(await read(agentPath)).toContain(
      "prompt: 'Groom every pet weekly.',",
    );
    expect(await read(skillPath)).toContain("name: 'grooming-tips',");

    const removed = requireSuccess(await pull(createExport()));
    expect(removed.deletions).toEqual(
      expect.arrayContaining([
        { universalIdentifier: AGENT_IDENTIFIER, relativePath: agentPath },
        { universalIdentifier: SKILL_IDENTIFIER, relativePath: skillPath },
      ]),
    );
    expect(removed.deletions).toHaveLength(2);
    await expect(read(agentPath)).rejects.toMatchObject({ code: 'ENOENT' });
    await expect(read(skillPath)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('keeps the trigger identifier an agent file declares when the server exports the one it derived', async () => {
    const agentPath = 'src/agents/pet-groomer.agent.ts';
    const buildAgent = ({
      triggerIdentifier,
      prompt = 'Plan the grooming of new pets.',
    }: {
      triggerIdentifier: string;
      prompt?: string;
    }) => ({
      universalIdentifier: AGENT_IDENTIFIER,
      name: 'pet-groomer',
      label: 'Pet Groomer',
      prompt,
      triggers: [
        {
          universalIdentifier: triggerIdentifier,
          type: 'CRON',
          settings: { pattern: '0 9 * * *' },
        },
      ],
    });
    const derivedIdentifier = getAgentTriggerUniversalIdentifier({
      applicationUniversalIdentifier: APPLICATION_IDENTIFIER,
      agentUniversalIdentifier: AGENT_IDENTIFIER,
      agentTriggerId: AGENT_TRIGGER_IDENTIFIER,
    });
    const exportAgent = (prompt?: string) => {
      const exported = createExport({ includeObject: false });

      return {
        ...exported,
        manifest: {
          ...exported.manifest,
          agents: [
            buildAgent({ triggerIdentifier: derivedIdentifier, prompt }),
          ],
        },
      };
    };

    await mkdir(join(appPath, 'src/agents'), { recursive: true });
    await writeFile(
      join(appPath, agentPath),
      `import { defineAgent } from 'twenty-sdk/define';

export default defineAgent(${JSON.stringify(
        buildAgent({ triggerIdentifier: AGENT_TRIGGER_IDENTIFIER }),
      )});
`,
    );
    expect(requireSuccess(await pull(exportAgent())).skipped).toEqual([]);

    const changed = requireSuccess(
      await pull(exportAgent('Groom every pet weekly.')),
    );

    expect(changed.skipped).toEqual([]);
    expect(await read(agentPath)).toContain(
      "prompt: 'Groom every pet weekly.',",
    );
    expect(await read(agentPath)).toContain(AGENT_TRIGGER_IDENTIFIER);
    expect(await read(agentPath)).not.toContain(derivedIdentifier);
  });

  it('retains a covered whole-file base until its remote deletion is confirmed', async () => {
    requireSuccess(await pull());
    const partialExport = createExport({
      includeObject: false,
      coverage: [
        {
          metadataName: 'objectMetadata',
          universalIdentifier: OBJECT_IDENTIFIER,
          status: 'UNSUPPORTED',
          reason: 'unsupported object',
        },
      ],
    });
    requireSuccess(await pull(partialExport));
    const result = requireSuccess(
      await pull({ ...partialExport, coverage: [] }),
    );

    expect(result.deletions).toEqual([
      { universalIdentifier: OBJECT_IDENTIFIER, relativePath: OBJECT_PATH },
    ]);
    await expect(read(OBJECT_PATH)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('preserves application edits while a newly skipped default role is retried', async () => {
    const exported = createExport();
    const role = {
      universalIdentifier: OTHER_IDENTIFIER,
      label: 'Reader',
      objectPermissions: [
        {
          universalIdentifier: INDEX_IDENTIFIER,
          objectUniversalIdentifier: OBJECT_IDENTIFIER,
          canReadObjectRecords: true,
        },
      ],
    };
    requireSuccess(
      await pull({
        ...exported,
        manifest: { ...exported.manifest, roles: [role] },
      }),
    );
    await rm(join(appPath, BASE_PATH));
    const partialExport = {
      ...exported,
      manifest: {
        ...exported.manifest,
        roles: [{ ...role, label: 'Changed role', objectPermissions: [] }],
      },
    };
    const first = requireSuccess(await pull(partialExport));
    expect(first.skipped).toContainEqual(
      expect.objectContaining({ universalIdentifier: OTHER_IDENTIFIER }),
    );
    const localApplication = (await read('src/application.config.ts')).replace(
      'Pets',
      'Locally edited application',
    );
    await writeFile(
      join(appPath, 'src/application.config.ts'),
      localApplication,
    );

    const second = requireSuccess(await pull(partialExport));
    expect(second.skipped).toContainEqual(
      expect.objectContaining({ universalIdentifier: OTHER_IDENTIFIER }),
    );
    expect(second.writes).toEqual([]);
    expect(await read('src/application.config.ts')).toBe(localApplication);
  });

  it('writes permission flags with the names the app SDK exports', async () => {
    const exported = createExport();
    const data = requireSuccess(
      await pull({
        ...exported,
        manifest: {
          ...exported.manifest,
          roles: [
            {
              universalIdentifier: OTHER_IDENTIFIER,
              label: 'Reader',
              permissionFlagUniversalIdentifiers: [
                SystemPermissionFlag.CONNECTED_ACCOUNTS,
                SystemPermissionFlag.APPLICATIONS,
              ],
            },
          ],
        },
      }),
    );
    const roleWrite = data.writes.find(
      (write) => write.universalIdentifier === OTHER_IDENTIFIER,
    );

    expect(roleWrite).toBeDefined();
    const role = await read(roleWrite?.relativePath ?? '');
    expect(role).toContain('SystemPermissionFlag.USER_APPS');
    expect(role).toContain('SystemPermissionFlag.WORKSPACE_APPS');
  });

  it('does not report a role file an older pull wrote with the former flag names', async () => {
    const exported = createExport();
    const exportWithRole = (label: string) => ({
      ...exported,
      manifest: {
        ...exported.manifest,
        roles: [
          {
            universalIdentifier: OTHER_IDENTIFIER,
            label,
            permissionFlagUniversalIdentifiers: [
              SystemPermissionFlag.CONNECTED_ACCOUNTS,
            ],
          },
        ],
      },
    });
    const pulled = requireSuccess(await pull(exportWithRole('Reader')));
    const rolePath =
      pulled.writes.find(
        (write) => write.universalIdentifier === OTHER_IDENTIFIER,
      )?.relativePath ?? '';
    await writeFile(
      join(appPath, rolePath),
      (await read(rolePath)).replace(
        'SystemPermissionFlag.USER_APPS',
        'SystemPermissionFlag.CONNECTED_ACCOUNTS',
      ),
    );
    await writePullBase({
      appPath,
      manifest: parseAppExport({
        value: exportWithRole('Reader'),
        universalIdentifier: APPLICATION_IDENTIFIER,
      }).manifest,
      target: TARGET,
      signal: new AbortController().signal,
    });

    const changed = requireSuccess(await pull(exportWithRole('Remote reader')));

    expect(changed.overwrittenLocalChanges).toEqual([]);
    expect(await read(rolePath)).toContain("label: 'Remote reader'");
  });

  it('deletes a remotely removed base entity and preserves a local-only definition', async () => {
    requireSuccess(await pull());
    const local = (await read(OBJECT_PATH))
      .split(OBJECT_IDENTIFIER)
      .join(OTHER_IDENTIFIER);
    await writeFile(join(appPath, 'src/objects/local.object.ts'), local);
    const data = requireSuccess(
      await pull(createExport({ includeObject: false })),
    );
    expect(data.deletions).toEqual([
      { universalIdentifier: OBJECT_IDENTIFIER, relativePath: OBJECT_PATH },
    ]);
    expect(data.localOnlyRelativePaths).toEqual([
      'src/objects/local.object.ts',
    ]);
    await expect(read(OBJECT_PATH)).rejects.toMatchObject({ code: 'ENOENT' });
    expect(await read('src/objects/local.object.ts')).toBe(local);
  });
  it.each([
    'origin',
    'workspace',
    'application',
    'unbound',
    'unreadable',
    'missing',
  ])('does not infer deletions from a %s base', async (kind) => {
    requireSuccess(await pull());
    const exported = createExport();
    const base = {
      version: kind === 'unbound' ? 1 : 2,
      target: {
        apiUrl: kind === 'origin' ? 'https://other.test' : TARGET.apiUrl,
        workspaceId:
          kind === 'workspace' ? OTHER_IDENTIFIER : TARGET.workspaceId,
      },
      applicationUniversalIdentifier:
        kind === 'application' ? OTHER_IDENTIFIER : APPLICATION_IDENTIFIER,
      manifest: {
        ...exported.manifest,
        application: {
          ...exported.manifest.application,
          universalIdentifier:
            kind === 'application' ? OTHER_IDENTIFIER : APPLICATION_IDENTIFIER,
        },
      },
    };
    await writeFile(
      join(appPath, BASE_PATH),
      kind === 'unreadable' ? '{broken' : JSON.stringify(base),
    );
    if (kind === 'missing') {
      await rm(join(appPath, BASE_PATH));
    }
    const data = requireSuccess(
      await pull(createExport({ includeObject: false })),
    );
    expect(data.base.status).toBe(
      ['origin', 'workspace', 'application'].includes(kind)
        ? 'other-target'
        : kind,
    );
    expect(data.deletions).toEqual([]);
    expect(await read(OBJECT_PATH)).toContain('defineObject');
  });
  it('does not infer deletions from malformed reconciliation state', async () => {
    requireSuccess(await pull());
    const base = JSON.parse(await read(BASE_PATH));
    base.unreconciledUniversalIdentifiers = ['not-an-identifier'];
    await writeFile(join(appPath, BASE_PATH), JSON.stringify(base));

    const result = requireSuccess(
      await pull(createExport({ includeObject: false })),
    );
    expect(result.base.status).toBe('unreadable');
    expect(result.deletions).toEqual([]);
    expect(await read(OBJECT_PATH)).toContain('defineObject');
  });
  it.each([
    null,
    {},
    { ...createExport(), coverage: undefined },
    {
      ...createExport(),
      application: {
        ...createExport().application,
        universalIdentifier: OTHER_IDENTIFIER,
      },
    },
    {
      ...createExport(),
      files: [{ folder: '.', path: 'package.json', content: '{}' }],
    },
  ])(
    'refuses an incomplete or unsupported export without writes (%#)',
    async (exported) => {
      expect(await pull(exported)).toMatchObject({
        success: false,
        error: { code: 'PULL_FAILED' },
      });
      expect((await readdir(appPath)).sort()).toEqual([
        'node_modules',
        'package.json',
      ]);
    },
  );
  it('rolls back dependencies and source when the final base commit fails', async () => {
    await writeFile(join(appPath, 'yarn.lock'), 'original-lock');
    requireSuccess(await pull());
    const originalPackageJson = await read('package.json');
    const originalObject = await read(OBJECT_PATH);
    const originalApplication = await read('src/application.config.ts');
    const originalBase = await read(BASE_PATH);
    const originalCopy = fileUtilities.copy;
    vi.spyOn(fileUtilities, 'copy').mockImplementation(
      async (source, destination) => {
        if (
          source.includes('pull-staging-') &&
          destination === join(appPath, BASE_PATH)
        ) {
          throw new Error('base write failed');
        }
        await originalCopy(source, destination);
      },
    );
    const exported = {
      ...createExport({ includeObject: false }),
      files: [
        { folder: 'dependencies', path: 'package.json', content: '{}' },
        { folder: 'dependencies', path: 'yarn.lock', content: 'changed-lock' },
      ],
    };
    exported.manifest.application.displayName = 'Changed app';
    expect(await pull(exported)).toMatchObject({
      success: false,
      error: { code: 'PULL_FAILED', message: 'base write failed' },
    });
    expect(await read(OBJECT_PATH)).toBe(originalObject);
    expect(await read('src/application.config.ts')).toBe(originalApplication);
    expect(await read(BASE_PATH)).toBe(originalBase);
    expect(await read('package.json')).toBe(originalPackageJson);
    expect(await read('yarn.lock')).toBe('original-lock');
    expect(await readdir(join(appPath, '.twenty/cli'))).toEqual([
      'pull-base.json',
    ]);
  });
  it('returns the complete result after a commit succeeds despite cancellation', async () => {
    const controller = new AbortController();
    const originalCopy = fileUtilities.copy;
    let releaseCopy: () => void = () => undefined;
    const blockedCopy = new Promise<void>((resolveCopy) => {
      releaseCopy = resolveCopy;
    });
    let markStarted: () => void = () => undefined;
    const started = new Promise<void>((resolveStarted) => {
      markStarted = resolveStarted;
    });
    vi.spyOn(fileUtilities, 'copy').mockImplementation(
      async (source, destination) => {
        await originalCopy(source, destination);
        if (destination === join(appPath, 'src/application.config.ts')) {
          controller.abort(new Error('stop pull'));
          markStarted();
          await blockedCopy;
        }
      },
    );
    let settled = false;
    const pending = pull(createExport(), TARGET, controller.signal).then(
      (result) => {
        settled = true;
        return result;
      },
    );
    await started;
    expect(settled).toBe(false);
    releaseCopy();
    const result = requireSuccess(await pending);
    expect(result.writes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ relativePath: OBJECT_PATH }),
      ]),
    );
    expect(await read(OBJECT_PATH)).toContain('defineObject');
    expect(JSON.parse(await read(BASE_PATH))).toMatchObject({ version: 2 });
    expect(await readdir(join(appPath, '.twenty/cli'))).toEqual([
      'pull-base.json',
    ]);
  });
  it('preserves an independent write failure racing with cancellation', async () => {
    requireSuccess(await pull());
    const base = await read(BASE_PATH);
    const controller = new AbortController();
    const originalCopy = fileUtilities.copy;
    vi.spyOn(fileUtilities, 'copy').mockImplementation(
      async (source, destination) => {
        if (source.includes('pull-staging-')) {
          controller.abort(new Error('stop'));
          throw new Error('disk failed');
        }
        await originalCopy(source, destination);
      },
    );
    expect(
      await pull(createExport({ label: 'Changed' }), TARGET, controller.signal),
    ).toMatchObject({
      success: false,
      error: { code: 'PULL_FAILED', message: 'disk failed' },
    });
    expect(await read(BASE_PATH)).toBe(base);
  });
  it('does not start writes for a pre-aborted call', async () => {
    expect(
      await pull(createExport(), TARGET, AbortSignal.abort()),
    ).toMatchObject({ success: false, error: { code: 'CANCELLED' } });
    expect((await readdir(appPath)).sort()).toEqual([
      'node_modules',
      'package.json',
    ]);
  });

  it('preserves a compiled locale from an unbound checkout', async () => {
    await mkdir(join(appPath, 'locales/compiled'), { recursive: true });
    const local = '{"local-id":"Local translation"}\n';
    await writeFile(join(appPath, 'locales/compiled/fr-FR.json'), local);
    const exported = createExport();
    const data = requireSuccess(
      await pull({
        ...exported,
        manifest: {
          ...exported.manifest,
          translations: {
            'fr-FR': {
              [generateMessageId('Pet', 'objectMetadata.labelSingular')]:
                'Animal',
            },
          },
        },
      }),
    );
    expect(data.deletions).toEqual([]);
    expect(await read('locales/compiled/fr-FR.json')).toBe(local);
    expect(await read('locales/fr-FR.json')).toContain('Animal');
  });

  it('reports overwritten locale edits and removes only base-owned locales', async () => {
    const exported = createExport();
    const translationIdentifier = generateMessageId(
      'Pet',
      'objectMetadata.labelSingular',
    );
    const translated = {
      ...exported,
      manifest: {
        ...exported.manifest,
        translations: {
          'fr-FR': { [translationIdentifier]: 'Animal' },
        },
      },
    };
    requireSuccess(await pull(translated));
    await writeFile(
      join(appPath, 'locales/fr-FR.json'),
      (await read('locales/fr-FR.json')).replace('Animal', 'Local'),
    );
    const changed = requireSuccess(
      await pull({
        ...translated,
        manifest: {
          ...translated.manifest,
          translations: {
            'fr-FR': { [translationIdentifier]: 'Serveur' },
          },
        },
      }),
    );
    expect(changed.overwrittenLocalChanges).toContainEqual({
      universalIdentifier: 'fr-FR',
      relativePath: 'locales/fr-FR.json',
    });
    const removed = requireSuccess(
      await pull({
        ...exported,
        manifest: { ...exported.manifest, translations: {} },
      }),
    );
    expect(removed.deletions).toContainEqual({
      universalIdentifier: 'fr-FR',
      relativePath: 'locales/fr-FR.json',
    });
  });

  it('allows read-only symlinked helpers while preserving them', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'twenty-pull-helpers-'));
    try {
      const helper = 'export const label = "shared";\n';
      await writeFile(join(outside, 'helper.ts'), helper);
      await mkdir(join(appPath, 'src'));
      await symlink(outside, join(appPath, 'src/shared'), 'dir');
      expect(requireSuccess(await readAppIdentity({ appPath }))).toEqual({
        application: null,
      });
      requireSuccess(await pull());
      expect(
        requireSuccess(await readAppIdentity({ appPath })).application
          ?.universalIdentifier,
      ).toBe(APPLICATION_IDENTIFIER);
      expect(await readFile(join(outside, 'helper.ts'), 'utf8')).toBe(helper);
    } finally {
      await rm(outside, { recursive: true, force: true });
    }
  });

  it.each([
    'https://user:password@example.test',
    'file:///tmp/example',
    'https://example.test/?secret=token',
  ])('refuses an unsafe target URL: %s', async (apiUrl) => {
    expect(await pull(createExport(), { ...TARGET, apiUrl })).toMatchObject({
      success: false,
      error: { code: 'INVALID_API_URL' },
    });
    expect((await readdir(appPath)).sort()).toEqual([
      'node_modules',
      'package.json',
    ]);
  });
  it('refuses symlinked source and base destinations', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'twenty-pull-outside-'));
    try {
      await symlink(outside, join(appPath, '.twenty'), 'dir');
      expect(await pull()).toMatchObject({
        success: false,
        error: { code: 'PULL_FAILED' },
      });
      expect(await readdir(outside)).toEqual([]);
      await rm(join(appPath, '.twenty'));
      await symlink(outside, join(appPath, 'src'), 'dir');
      expect(await pull()).toMatchObject({
        success: false,
        error: { code: 'PULL_FAILED' },
      });
      expect(await readdir(outside)).toEqual([]);
    } finally {
      await rm(outside, { recursive: true, force: true });
    }
  });
  it('accepts absent and null collections, preserves new server collections in the baseline', async () => {
    const exported = createExport();
    const data = requireSuccess(
      await pull({
        ...exported,
        manifest: {
          application: exported.manifest.application,
          fields: null,
          futureEntities: [
            { universalIdentifier: OTHER_IDENTIFIER, value: 'future' },
          ],
        },
      }),
    );
    expect(data.writes.map(({ relativePath }) => relativePath)).toEqual([
      APPLICATION_PATH,
      CONSTANT_PATH,
    ]);
    expect(JSON.parse(await read(BASE_PATH)).manifest).toEqual({
      application: exported.manifest.application,
      fields: null,
      futureEntities: [
        { universalIdentifier: OTHER_IDENTIFIER, value: 'future' },
      ],
    });
  });

  it('reports incomplete rollback and retains originals even if staging cleanup fails', async () => {
    requireSuccess(await pull());
    const original = await read(OBJECT_PATH);
    const originalCopy = fileUtilities.copy;
    vi.spyOn(fileUtilities, 'copy').mockImplementation(
      async (source, destination) => {
        if (
          source.includes('pull-staging-') ||
          source.includes('pull-backup-')
        ) {
          throw new Error('copy failed');
        }
        await originalCopy(source, destination);
      },
    );
    vi.spyOn(fileUtilities, 'remove').mockRejectedValue(
      new Error('cleanup failed'),
    );
    const result = await pull(createExport({ label: 'Changed' }));
    expect(result).toMatchObject({
      success: false,
      error: {
        code: 'PULL_FAILED',
        details: { outcome: 'unknown', backupDirectory: expect.any(String) },
      },
    });
    if (result.success || !('details' in result.error)) {
      throw new Error('Expected recovery details');
    }
    const details = result.error.details;
    const backupDirectory = details?.backupDirectory;
    if (typeof backupDirectory !== 'string') {
      throw new Error('Expected backup path');
    }
    expect(await readFile(join(backupDirectory, OBJECT_PATH), 'utf8')).toBe(
      original,
    );
  });

  it('reports a completed pull when only temporary directory cleanup fails', async () => {
    vi.spyOn(fileUtilities, 'remove').mockRejectedValue(
      new Error('cleanup failed'),
    );
    expect(await pull()).toMatchObject({
      success: false,
      error: { code: 'PULL_FAILED', details: { outcome: 'pulled' } },
    });
    expect(JSON.parse(await read(BASE_PATH))).toMatchObject({ version: 2 });
    expect(await read(OBJECT_PATH)).toContain('defineObject');
  });
  it('keeps a remotely deleted object file containing a new local field', async () => {
    requireSuccess(await pull());
    const local = (await read(OBJECT_PATH)).replace(
      'fields: [',
      `fields: [{
      universalIdentifier: '${INDEX_IDENTIFIER}', name: 'localNote', label: 'Local note', type: 'TEXT',
    },`,
    );
    await writeFile(join(appPath, OBJECT_PATH), local);

    const result = requireSuccess(
      await pull(createExport({ includeObject: false })),
    );

    expect(result.deletions).toEqual([]);
    expect(await read(OBJECT_PATH)).toBe(local);
    expect(result.skipped).toContainEqual(
      expect.objectContaining({
        kind: 'object',
        universalIdentifier: OBJECT_IDENTIFIER,
        reason: expect.stringContaining(INDEX_IDENTIFIER),
      }),
    );
  });
});
