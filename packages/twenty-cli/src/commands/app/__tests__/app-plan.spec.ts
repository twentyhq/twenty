import { buildTestAppWorker } from '@/app/__tests__/utils/build-test-app-worker';
import { writeTestSourceSdk } from '@/app/__tests__/utils/write-test-source-sdk';
import { rm, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readGraphqlRequest } from '@/__tests__/utils/read-graphql-request';
import { isDefined } from 'twenty-shared/utils';
import {
  afterAll,
  beforeAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  parseSingleJsonLine,
  runCliForTest,
} from '@/__tests__/utils/run-cli-for-test';
import { sendJson, startTestServer } from '@/__tests__/utils/start-test-server';

const worker = vi.hoisted(() => ({ modulePath: '', execArgv: [] as string[] }));

vi.mock('@/app/get-app-worker-launch', () => ({
  getAppWorkerLaunch: () => worker,
}));

let workerDirectory: string;

beforeAll(async () => {
  workerDirectory = await mkdtemp(join(tmpdir(), 'twenty-command-worker-'));
  await buildTestAppWorker(workerDirectory, { useToolingFixture: true });
  worker.modulePath = join(workerDirectory, 'app-worker.cjs');
}, 60_000);

afterAll(() => rm(workerDirectory, { recursive: true, force: true }));

const APPLICATION_ID = 'e7b1c2d3-0001-4000-a000-000000000001';
const APPLICATION = {
  universalIdentifier: APPLICATION_ID,
  name: 'plan-app',
  displayName: 'Plan App',
};
const MANIFEST = { application: APPLICATION };
const ACTIONS = [
  {
    type: 'create',
    metadataName: 'logicFunction',
    flatEntity: { name: 'sendWelcome', universalIdentifier: 'function-id' },
  },
  {
    type: 'update',
    metadataName: 'fieldMetadata',
    universalIdentifier: 'field-id',
    flatEntity: { name: 'name' },
    diff: { label: { before: 'Name', after: 'Full name' } },
  },
  {
    type: 'delete',
    metadataName: 'objectMetadata',
    universalIdentifier: 'object-id',
    flatEntity: { nameSingular: 'company' },
  },
  {
    type: 'delete',
    metadataName: 'view',
    universalIdentifier: 'view-id',
    flatEntity: { name: 'Old view' },
  },
];

const planResponse = (
  actions: unknown = ACTIONS,
  applicationUniversalIdentifier = APPLICATION_ID,
) => ({
  data: { syncApplication: { applicationUniversalIdentifier, actions } },
});

const INSTALLED_APPLICATIONS = [
  { universalIdentifier: 'billing-id', version: '1.2.0' },
];
const APPLICATION_CHANGES = [
  {
    type: 'INSTALL',
    universalIdentifier: 'billing-id',
    name: 'Billing',
    currentVersion: null,
    targetVersion: '1.2.0',
    requestedCapabilities: ['HTTP', 'EMAIL'],
    requestedIframeMediaPermissions: [
      { origin: 'https://calls.example.com', microphone: true, camera: false },
    ],
  },
  {
    type: 'UPGRADE',
    universalIdentifier: 'calls-id',
    name: 'Calls',
    currentVersion: '1.0.0',
    targetVersion: '2.0.0',
    requestedCapabilities: [],
    requestedIframeMediaPermissions: [],
  },
  {
    type: 'ENABLE_AUTO_UPGRADE',
    universalIdentifier: 'calls-id',
    name: 'Calls',
    currentVersion: '1.0.0',
    targetVersion: null,
    requestedCapabilities: [],
    requestedIframeMediaPermissions: [],
  },
  {
    type: 'DISABLE_AUTO_UPGRADE',
    universalIdentifier: 'notes-id',
    name: 'Notes',
    currentVersion: '3.0.0',
    targetVersion: null,
    requestedCapabilities: [],
    requestedIframeMediaPermissions: [],
  },
  {
    type: 'UNINSTALL',
    universalIdentifier: 'legacy-id',
    name: 'Legacy',
    currentVersion: '0.9.0',
    targetVersion: null,
    requestedCapabilities: [],
    requestedIframeMediaPermissions: [],
  },
];

const state: {
  response: unknown;
  status: number;
  changes: unknown;
  customApplicationId: string;
} = {
  response: planResponse(),
  status: 200,
  changes: [],
  customApplicationId: APPLICATION_ID,
};
const server = await startTestServer((request, response) => {
  const { query } = readGraphqlRequest(request);

  if (query.includes('currentWorkspace')) {
    return sendJson(response, 200, {
      data: {
        currentWorkspace: {
          id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
          workspaceCustomApplication: {
            universalIdentifier: state.customApplicationId,
          },
        },
      },
    });
  }

  if (query.includes('findInstalledApplicationChanges')) {
    return sendJson(response, 200, {
      data: { findInstalledApplicationChanges: state.changes },
    });
  }

  return sendJson(response, state.status, state.response);
});

const graphqlError = (code: string, subCode?: string, path?: string) => ({
  data: null,
  errors: [
    {
      message: 'The server refused the preview.',
      ...(isDefined(path) ? { path: [path] } : {}),
      extensions: { code, subCode },
    },
  ],
});

describe('app plan', () => {
  let appPath: string;

  const run = (...args: string[]) =>
    runCliForTest(['app', 'plan', '--path', appPath, ...args]);
  const runJson = async (...args: string[]) => {
    const result = await run(...args, '--json');

    return { ...result, envelope: parseSingleJsonLine(result.stdout) };
  };
  const writeBuild = async (overrides: Record<string, unknown> = {}) => {
    const build = {
      buildId: 'build-id',
      contentHash: 'a'.repeat(64),
      application: APPLICATION,
      manifestFormat: 'twenty-application',
      manifest: MANIFEST,
      files: [],
      ...overrides,
    };

    await writeFile(
      join(appPath, 'test-tooling.cjs'),
      `
      const fs = require('node:fs');
      exports.buildSourceSnapshot = async () => {
        console.log('project output');
        fs.appendFileSync(__dirname + '/builds.txt', 'built\\n');
        return { success: true, data: ${JSON.stringify(build)}, diagnostics: [] };
      };
      exports.releaseSourceSnapshot = async ({ buildId }) => {
        fs.writeFileSync(__dirname + '/released.txt', buildId);
        return { success: true, data: null, diagnostics: [] };
      };
    `,
    );
  };

  beforeEach(async () => {
    appPath = await mkdtemp(join(tmpdir(), 'twenty-cli-plan-'));
    await writeFile(
      join(appPath, 'package.json'),
      JSON.stringify({
        name: 'plan-app',
        devDependencies: { 'twenty-sdk': '9.9.9' },
      }),
    );
    await writeTestSourceSdk({ appPath });
    await writeBuild();
    await mkdir(join(appPath, '.twenty'), { recursive: true });
    await writeFile(join(appPath, '.twenty', 'base.json'), 'existing base');
    vi.stubEnv('TWENTY_API_URL', server.url);
    vi.stubEnv('TWENTY_API_KEY', 'plan-test-key');
    vi.stubEnv('TWENTY_REMOTE', '');
    state.response = planResponse();
    state.status = 200;
    state.changes = [];
    state.customApplicationId = APPLICATION_ID;
    server.requests.length = 0;
  });

  afterEach(() => vi.unstubAllEnvs());
  afterAll(() => server.close());

  it.each([
    { flags: [], inferDeletion: undefined },
    { flags: ['--prune'], inferDeletion: true },
    { flags: ['--no-prune'], inferDeletion: false },
  ])(
    'requests only a dry run with $flags',
    async ({ flags, inferDeletion }) => {
      const { envelope, exitCode, stdout } = await runJson(...flags);

      expect(exitCode).toBe(0);
      expect(envelope).toMatchObject({
        command: 'app plan',
        target: { apiUrl: server.url },
        data: {
          application: APPLICATION,
          plan: true,
          inferDeletionFromMissingEntities: inferDeletion ?? null,
          actions: ACTIONS,
          summary: { create: 1, update: 1, delete: 2, destructive: 1 },
        },
      });
      expect(envelope.data).not.toHaveProperty('manifest');
      expect(stdout).not.toContain('plan-test-key');
      expect(envelope.data.diagnostics).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'PROJECT_OUTPUT' }),
        ]),
      );
      expect(server.requests).toHaveLength(1);
      expect(server.requests[0]).toMatchObject({
        path: '/metadata',
        headers: { authorization: 'Bearer plan-test-key' },
      });
      expect(readGraphqlRequest(server.requests[0])).toMatchObject({
        query: expect.stringContaining('mutation PreviewApplication'),
      });
      expect(readGraphqlRequest(server.requests[0]).arguments).toEqual({
        dryRun: true,
        manifest: MANIFEST,
        ...(isDefined(inferDeletion) && {
          inferDeletionFromMissingEntities: inferDeletion,
        }),
      });
      expect(await readFile(join(appPath, 'builds.txt'), 'utf8')).toBe(
        'built\n',
      );
      expect(await readFile(join(appPath, 'released.txt'), 'utf8')).toBe(
        'build-id',
      );
      expect(
        await readFile(join(appPath, '.twenty', 'base.json'), 'utf8'),
      ).toBe('existing base');
    },
  );

  it('shows every deletion, the selected target and the plan limitation', async () => {
    const { stdout, exitCode } = await run();

    expect(exitCode).toBe(0);
    for (const text of [
      'Plan for Plan App',
      server.url,
      'Twenty will perform the following actions:',
      '  # logicFunction "sendWelcome" will be created',
      '  + name = "sendWelcome"',
      '  # fieldMetadata "name" will be updated in-place',
      '  ~ label = "Name" -> "Full name"',
      '  # objectMetadata "company" will be destroyed',
      '  # view "Old view" will be destroyed',
      'Plan: 1 to add, 1 to change, 2 to destroy.',
      '--no-prune',
      'Warning: 1 destructive change(s) will permanently delete data.',
      '  - objectMetadata "company": drops the table and all its rows',
      'Nothing was registered',
      'different actions',
    ]) {
      expect(stdout).toContain(text);
    }
    expect(stdout).not.toContain('project output');
  });

  it('shows the applications to install, upgrade and uninstall with what they request', async () => {
    state.changes = APPLICATION_CHANGES;
    await writeBuild({
      installedApplications: INSTALLED_APPLICATIONS,
    });

    const { stdout, exitCode } = await run('--prune');

    expect(exitCode).toBe(0);
    for (const text of [
      '  + Billing 1.2.0 will be installed',
      'gets the capabilities: HTTP, EMAIL',
      'gets access to: microphone (https://calls.example.com)',
      '  ~ Calls 1.0.0 -> 2.0.0 will be upgraded',
      '  ~ Calls 1.0.0 will have auto-upgrade turned on',
      '  ~ Notes 3.0.0 will have auto-upgrade turned off',
      '  - Legacy 0.9.0 will be uninstalled, with all its objects, fields and data',
      'Plan: 1 to add, 1 to change, 2 to destroy.',
    ]) {
      expect(stdout).toContain(text);
    }
    expect(server.requests).toHaveLength(3);
  });

  it('refuses the installed applications of an app that is not the workspace custom one', async () => {
    state.customApplicationId = 'e7b1c2d3-0002-4000-a000-000000000002';
    await writeBuild({ installedApplications: INSTALLED_APPLICATIONS });

    const { envelope, exitCode } = await runJson();

    expect(exitCode).not.toBe(0);
    expect(envelope.error).toMatchObject({
      code: 'INVALID_INPUT',
      message: expect.stringContaining('only the workspace custom app can do'),
    });
    expect(server.requests).toHaveLength(1);
  });

  it('reports the application changes when the metadata plan needs them first', async () => {
    state.changes = [APPLICATION_CHANGES[0]];
    state.response = graphqlError('BAD_USER_INPUT');
    await writeBuild({
      installedApplications: INSTALLED_APPLICATIONS,
    });

    const human = await run();
    const { envelope, exitCode } = await runJson();

    expect(human.exitCode).toBe(0);
    expect(human.stdout).toContain('  + Billing 1.2.0 will be installed');
    expect(human.stdout).toContain('once these applications are installed');
    expect(exitCode).toBe(0);
    expect(envelope.data).toMatchObject({
      applicationChanges: [APPLICATION_CHANGES[0]],
      actions: null,
      summary: null,
      metadataPlanError: {
        code: 'GRAPHQL_ERROR',
        message: 'The server refused the preview.',
      },
    });
  });

  it('does not offer --no-prune when deletions were requested with --prune', async () => {
    const { stdout, exitCode } = await run('--prune');

    expect(exitCode).toBe(0);
    expect(stdout).toContain('Plan: 1 to add, 1 to change, 2 to destroy.');
    expect(stdout).not.toContain('--no-prune');
  });

  it.each([
    { flags: ['--no-delete'], inferDeletion: false },
    { flags: ['--no-delete', '--prune'], inferDeletion: true },
  ])(
    'accepts the deprecated --no-delete with a warning for $flags',
    async ({ flags, inferDeletion }) => {
      const { envelope, exitCode } = await runJson(...flags);

      expect(exitCode).toBe(0);
      expect(envelope.data.inferDeletionFromMissingEntities).toBe(
        inferDeletion,
      );
      expect(envelope.warnings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'DEPRECATED_OPTION' }),
        ]),
      );
      expect(readGraphqlRequest(server.requests[0]).arguments).toMatchObject({
        inferDeletionFromMissingEntities: inferDeletion,
      });
    },
  );

  it('reports an empty plan as a success', async () => {
    state.response = planResponse([]);
    const { stdout, exitCode } = await run();

    expect(exitCode).toBe(0);
    expect(stdout).toContain('No changes.');
    expect(stdout).toContain('Plan for Plan App');
  });

  it('truncates long values in human output but keeps them whole in JSON', async () => {
    const name = 'very-long-name-'.repeat(1000);
    const action = {
      type: 'delete',
      metadataName: 'view',
      universalIdentifier: 'long-view',
      flatEntity: { name },
    };

    state.response = planResponse([action, ...ACTIONS]);
    const human = await run();
    const { envelope, exitCode } = await runJson();

    expect(human.exitCode).toBe(0);
    expect(human.stdout.length).toBeLessThan(2500);
    expect(human.stdout).toContain(`${JSON.stringify(name).slice(0, 79)}…`);
    expect(human.stdout).toContain('Old view');
    expect(human.stdout).toContain('3 to destroy');
    expect(exitCode).toBe(0);
    expect(envelope.data.actions[0].flatEntity.name).toBe(name);
  });

  it('shows secret application variables as secret and redacts other values', async () => {
    state.response = planResponse([
      {
        type: 'create',
        metadataName: 'applicationVariable',
        flatEntity: {
          key: 'API_TOKEN',
          value: 'created-secret',
          isSecret: true,
        },
      },
      {
        type: 'create',
        metadataName: 'applicationVariable',
        flatEntity: { key: 'REGION', value: 'eu', isSecret: false },
      },
      {
        type: 'update',
        metadataName: 'applicationVariable',
        universalIdentifier: 'variable-id',
        flatEntity: { key: 'API_TOKEN', isSecret: true },
        diff: { value: { before: 'old-secret', after: 'new-secret' } },
      },
    ]);
    const { stdout, exitCode } = await run();

    expect(exitCode).toBe(0);
    expect(stdout).toContain('  + value    = (secret)');
    expect(stdout).toContain('  + value    = "(redacted)"');
    expect(stdout).toContain('  ~ value = (secret) -> (secret)');
    for (const value of [
      'created-secret',
      '"eu"',
      'old-secret',
      'new-secret',
    ]) {
      expect(stdout).not.toContain(value);
    }
  });

  it.each([undefined, 'syncApplication'])(
    'refuses an unregistered app without creating it when the error path is %s',
    async (path) => {
      state.response = graphqlError('NOT_FOUND', 'APPLICATION_NOT_FOUND', path);
      const { envelope, exitCode } = await runJson();

      expect(exitCode).toBe(1);
      expect(envelope.error).toMatchObject({
        code: 'PLAN_UNAVAILABLE',
        hint: expect.stringContaining('twenty app apply --create'),
        details: { plan: true, applicationUniversalIdentifier: APPLICATION_ID },
      });
      expect(server.requests).toHaveLength(1);
      expect(server.requests[0].body).not.toMatch(
        /createApplication|createDevelopment|FileUpload/,
      );
      expect(await readFile(join(appPath, 'released.txt'), 'utf8')).toBe(
        'build-id',
      );
    },
  );

  it.each([
    ['FORBIDDEN', undefined, 'syncApplication', 'PERMISSION_DENIED', 3],
    ['UNAUTHENTICATED', undefined, 'syncApplication', 'AUTH_REQUIRED', 3],
    ['NOT_FOUND', 'FIELD_NOT_FOUND', 'syncApplication', 'GRAPHQL_ERROR', 1],
    ['NOT_FOUND', undefined, 'syncApplication', 'GRAPHQL_ERROR', 1],
    ['NOT_FOUND', 'APPLICATION_NOT_FOUND', 'anotherField', 'GRAPHQL_ERROR', 1],
    [
      'BAD_USER_INPUT',
      'SERVER_VERSION_INCOMPATIBLE',
      'syncApplication',
      'GRAPHQL_ERROR',
      1,
    ],
  ] as const)(
    'preserves the server refusal %s/%s at %s',
    async (code, subCode, path, expectedCode, expectedExitCode) => {
      state.response = graphqlError(String(code), subCode, path);
      const { envelope, exitCode } = await runJson();

      expect(exitCode).toBe(expectedExitCode);
      expect(envelope.error.code).toBe(expectedCode);
      expect(server.requests).toHaveLength(1);
    },
  );

  it.each([
    null,
    [],
    planResponse(null),
    planResponse(ACTIONS, 'another-app'),
    planResponse([{ type: 'delete', metadataName: 'objectMetadata' }]),
    planResponse([{ type: 'unknown', metadataName: 'fieldMetadata' }]),
    planResponse([
      {
        type: 'update',
        metadataName: 'fieldMetadata',
        universalIdentifier: 'id',
        diff: { label: 'invalid' },
      },
    ]),
  ])('rejects malformed preview %j', async (response) => {
    state.response = response;
    const { envelope, exitCode } = await runJson();

    expect(exitCode).toBe(1);
    expect(envelope.error.code).toBe('INVALID_RESPONSE');
  });

  it('fails instead of truncating a plan over the action limit', async () => {
    state.response = planResponse(
      Array.from({ length: 10001 }, () => ACTIONS[0]),
    );
    const { envelope, exitCode } = await runJson();

    expect(exitCode).toBe(1);
    expect(envelope.error.code).toBe('RESPONSE_LIMIT_EXCEEDED');
  });

  it('accepts a diff whose undefined side was omitted by JSON serialization', async () => {
    const action = {
      type: 'update',
      metadataName: 'fieldMetadata',
      universalIdentifier: 'field-id',
      diff: { description: { after: 'New description' } },
    };

    state.response = planResponse([action]);
    const { envelope, exitCode } = await runJson();

    expect(exitCode).toBe(0);
    expect(envelope.data.actions).toEqual([action]);
  });

  it('does not expose an unvalidated partial plan on GraphQL failure', async () => {
    state.response = {
      ...graphqlError('METADATA_VALIDATION_FAILED'),
      data: {
        syncApplication: {
          actions: [
            { metadataName: 'applicationVariable', value: 'SECRET_PARTIAL' },
          ],
        },
      },
    };
    const { envelope, stdout, stderr, exitCode } = await runJson();

    expect(exitCode).toBe(1);
    expect(envelope.error).toMatchObject({
      code: 'GRAPHQL_ERROR',
      details: { data: null },
    });
    expect(stdout + stderr).not.toContain('SECRET_PARTIAL');
  });

  it('lists each metadata validation error', async () => {
    const backslashError = {
      code: 'INVALID_LOGIC_FUNCTION_INPUT',
      message: 'Resource path must not contain backslashes',
      userFriendlyMessage: 'Source path is invalid',
    };

    state.response = {
      data: null,
      errors: [
        {
          message:
            'Validation errors occurred while syncing application manifest metadata',
          extensions: {
            code: 'METADATA_VALIDATION_FAILED',
            errors: {
              logicFunction: [
                {
                  status: 'fail',
                  type: 'create',
                  metadataName: 'logicFunction',
                  flatEntityMinimalInformation: {
                    universalIdentifier: 'logic-function-id',
                  },
                  errors: [backslashError],
                },
              ],
              frontComponent: [
                {
                  status: 'fail',
                  type: 'create',
                  metadataName: 'frontComponent',
                  flatEntityMinimalInformation: {
                    universalIdentifier: 'front-component-id',
                    name: 'Camperstop',
                  },
                  errors: [backslashError],
                },
              ],
            },
          },
        },
      ],
    };

    const { stderr, exitCode } = await run();

    expect(exitCode).toBe(1);
    expect(stderr).toContain(
      '• logicFunction logic-function-id: Source path is invalid (Resource path must not contain backslashes)',
    );
    expect(stderr).toContain(
      '• frontComponent Camperstop: Source path is invalid (Resource path must not contain backslashes)',
    );

    expect(stderr.match(/Source path is invalid/g)).toHaveLength(2);

    const { envelope } = await runJson();

    expect(envelope.error.details.validationErrors).toEqual([
      {
        metadataName: 'logicFunction',
        entityLabel: 'logic-function-id',
        code: 'INVALID_LOGIC_FUNCTION_INPUT',
        userFriendlyMessage: 'Source path is invalid',
        message: 'Resource path must not contain backslashes',
      },
      {
        metadataName: 'frontComponent',
        entityLabel: 'Camperstop',
        code: 'INVALID_LOGIC_FUNCTION_INPUT',
        userFriendlyMessage: 'Source path is invalid',
        message: 'Resource path must not contain backslashes',
      },
    ]);
  });

  it('does not interpret an endpoint 404 as a missing app registration', async () => {
    state.status = 404;
    state.response = { message: 'Endpoint missing' };
    const { envelope, exitCode } = await runJson();

    expect(exitCode).toBe(4);
    expect(envelope.error.code).toBe('NOT_FOUND');
    expect(server.requests).toHaveLength(1);
  });

  it('rejects an unsupported SDK before contacting the workspace', async () => {
    await writeTestSourceSdk({ appPath, hasSourceExports: false });
    const { envelope, exitCode } = await runJson();

    expect(exitCode).toBe(1);
    expect(envelope.error.code).toBe('SDK_SOURCE_UNSUPPORTED');
    expect(server.requests).toHaveLength(0);
    await expect(readFile(join(appPath, 'builds.txt'))).rejects.toMatchObject({
      code: 'ENOENT',
    });
  });

  it.each([true, false, undefined])(
    'redacts variable values with isSecret %s, including previous values',
    async (isSecret) => {
      state.response = planResponse([
        {
          type: 'update',
          metadataName: 'applicationVariable',
          universalIdentifier: 'variable-id',
          flatEntity: { name: 'API_TOKEN', value: 'SECRET_AFTER', isSecret },
          diff: {
            value: { before: 'SECRET_BEFORE', after: 'SECRET_AFTER' },
            isSecret: { before: true, after: isSecret ?? null },
          },
        },
      ]);
      const { stdout, stderr, envelope, exitCode } = await runJson();

      expect(exitCode).toBe(0);
      expect(stdout + stderr).not.toContain('SECRET_');
      expect(envelope.data.actions[0]).toMatchObject({
        flatEntity: { value: '(redacted)' },
        diff: { value: { before: '(redacted)', after: '(redacted)' } },
      });
    },
  );

  it.each([
    { manifestFormat: 'future-format' },
    { manifest: { application: { universalIdentifier: 'other-app' } } },
  ])(
    'rejects an incompatible build %j before any request',
    async (overrides) => {
      await writeBuild(overrides);
      const { envelope, exitCode } = await runJson();

      expect(exitCode).toBe(1);
      expect(envelope.error.code).toBe('TOOLING_UNSUPPORTED');
      expect(server.requests).toHaveLength(0);
    },
  );

  it('advertises the read-only preview and its permission in the catalog', async () => {
    const { stdout } = await runCliForTest(['commands', '--json']);

    expect(parseSingleJsonLine(stdout).data.commands).toContainEqual(
      expect.objectContaining({
        name: 'app plan',
        writes: false,
        needsProject: true,
        needsTarget: true,
        requiredPermissions: ['APPLICATIONS'],
        flags: expect.arrayContaining(['--prune', '--no-prune']),
      }),
    );
    expect(server.requests).toHaveLength(0);
  });
});
